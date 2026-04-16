/**
 * Bayesian Knowledge Tracing (BKT)
 *
 * Models per-concept knowledge as a hidden Markov process with 4 parameters:
 *   P(L)  – probability student currently knows the concept
 *   P(T)  – probability of learning on any given practice attempt
 *   P(S)  – slip: probability of wrong answer despite knowing
 *   P(G)  – guess: probability of correct answer despite not knowing
 *
 * Extended with an exponential forgetting curve so mastery decays when a
 * concept has not been practised for several days.
 */

import pg from 'pg';
import { v4 as uuid } from 'uuid';

// ── Types ──────────────────────────────────────────────────────────────────

export interface BKTParams {
  pKnow: number;          // P(L) – current knowledge probability (0–1)
  pLearn: number;         // P(T) – learning rate per attempt
  pSlip: number;          // P(S) – slip probability
  pGuess: number;         // P(G) – guess probability
  pForget: number;        // λ    – forgetting rate (per day, exponential)
  lastPracticedAt?: Date;
}

export interface BKTUpdateResult {
  paramsAfter: BKTParams;
  predictedCorrect: number;   // P(correct) before this answer
  masteryDelta: number;
}

// ── Defaults ───────────────────────────────────────────────────────────────

/** Reasonable starting parameters for a new concept. */
export const DEFAULT_BKT_PARAMS: Omit<BKTParams, 'pKnow'> = {
  pLearn: 0.1,
  pSlip: 0.1,
  pGuess: 0.2,
  pForget: 0.005, // 0.5% decay per day (~87% retention after 30 days)
};

// ── Core algorithm ─────────────────────────────────────────────────────────

/**
 * Apply exponential forgetting since last practice.
 * Returns adjusted P(L) after time-based decay.
 */
export function applyForgetting(params: BKTParams): number {
  if (!params.lastPracticedAt) return params.pKnow;
  const daysSince =
    (Date.now() - params.lastPracticedAt.getTime()) / (1000 * 60 * 60 * 24);
  // Clamp to [0, 1]
  return Math.max(0, Math.min(1, params.pKnow * Math.exp(-params.pForget * daysSince)));
}

/**
 * Predict probability of a correct answer given current BKT params.
 * Accounts for forgetting before prediction.
 */
export function predictCorrect(params: BKTParams): number {
  const pKnow = applyForgetting(params);
  return pKnow * (1 - params.pSlip) + (1 - pKnow) * params.pGuess;
}

/**
 * Update BKT state given an observed response.
 *
 * Steps:
 *  1. Apply forgetting curve to current P(L)
 *  2. Compute posterior P(L | observation) via Bayes
 *  3. Apply learning transition: P(L') = P(L|obs) + (1 – P(L|obs)) * P(T)
 */
export function updateBKT(params: BKTParams, correct: boolean): BKTUpdateResult {
  const pKnowWithForgetting = applyForgetting(params);
  const predictedBeforeAnswer = predictCorrect({ ...params, pKnow: pKnowWithForgetting });

  // Bayesian posterior
  let pKnowGivenObs: number;
  if (correct) {
    const numerator   = pKnowWithForgetting * (1 - params.pSlip);
    const denominator = numerator + (1 - pKnowWithForgetting) * params.pGuess;
    pKnowGivenObs = denominator > 0 ? numerator / denominator : pKnowWithForgetting;
  } else {
    const numerator   = pKnowWithForgetting * params.pSlip;
    const denominator = numerator + (1 - pKnowWithForgetting) * (1 - params.pGuess);
    pKnowGivenObs = denominator > 0 ? numerator / denominator : pKnowWithForgetting;
  }

  // Learning transition
  const pKnowNew = pKnowGivenObs + (1 - pKnowGivenObs) * params.pLearn;

  const paramsAfter: BKTParams = {
    ...params,
    pKnow: Math.max(0, Math.min(1, pKnowNew)),
    lastPracticedAt: new Date(),
  };

  return {
    paramsAfter,
    predictedCorrect: predictedBeforeAnswer,
    masteryDelta: paramsAfter.pKnow - params.pKnow,
  };
}

/**
 * Adaptive parameter calibration using a windowed accuracy estimate.
 * Adjusts pSlip / pGuess / pLearn after accumulating enough responses.
 */
export function calibrateParams(
  params: BKTParams,
  recentResponses: boolean[], // ordered oldest → newest
): BKTParams {
  if (recentResponses.length < 5) return params;

  const correctCount = recentResponses.filter(Boolean).length;
  const accuracy     = correctCount / recentResponses.length;
  const window       = recentResponses.slice(-10);
  const recentAcc    = window.filter(Boolean).length / window.length;

  // Heuristic adjustments (conservative, avoids over-fitting)
  let { pSlip, pGuess, pLearn } = params;

  // If consistently correct but not "knowing" → lower slip
  if (accuracy > 0.85 && params.pKnow > 0.7) {
    pSlip = Math.max(0.03, pSlip * 0.95);
  }
  // If consistently wrong but knowledge is high → raise slip
  if (accuracy < 0.4 && params.pKnow > 0.6) {
    pSlip = Math.min(0.3, pSlip * 1.05);
  }
  // If improving rapidly → raise pLearn
  const improving = recentAcc > accuracy;
  if (improving) {
    pLearn = Math.min(0.4, pLearn * 1.05);
  }
  // If stagnant despite practice → lower pLearn
  if (!improving && recentResponses.length > 15) {
    pLearn = Math.max(0.02, pLearn * 0.98);
  }

  return { ...params, pSlip, pGuess, pLearn };
}

// ── Database helpers ───────────────────────────────────────────────────────

export async function getBKTParams(
  pool: pg.Pool,
  userId: string,
  conceptId: string,
): Promise<BKTParams> {
  const result = await pool.query(
    'SELECT * FROM bkt_params WHERE user_id = $1 AND concept_id = $2',
    [userId, conceptId],
  );

  if (result.rows.length === 0) {
    return { pKnow: 0.3, ...DEFAULT_BKT_PARAMS };
  }

  const row = result.rows[0];
  return {
    pKnow:          row.p_know,
    pLearn:         row.p_learn,
    pSlip:          row.p_slip,
    pGuess:         row.p_guess,
    pForget:        row.p_forget,
    lastPracticedAt: row.last_practiced_at ? new Date(row.last_practiced_at) : undefined,
  };
}

export async function saveBKTParams(
  pool: pg.Pool,
  userId: string,
  conceptId: string,
  params: BKTParams,
): Promise<void> {
  await pool.query(
    `INSERT INTO bkt_params (id, user_id, concept_id, p_know, p_learn, p_slip, p_guess, p_forget, last_practiced_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
     ON CONFLICT (user_id, concept_id)
     DO UPDATE SET
       p_know = $4, p_learn = $5, p_slip = $6, p_guess = $7, p_forget = $8,
       last_practiced_at = $9, updated_at = NOW()`,
    [
      uuid(), userId, conceptId,
      params.pKnow, params.pLearn, params.pSlip, params.pGuess, params.pForget,
      params.lastPracticedAt ?? null,
    ],
  );
}

/**
 * Record a response and return the updated BKT state.
 * Also syncs `concept_mastery` so existing dashboards stay current.
 */
export async function recordResponseAndUpdateBKT(
  pool: pg.Pool,
  userId: string,
  conceptId: string,
  courseId: string,
  correct: boolean,
): Promise<BKTUpdateResult & { bktParams: BKTParams }> {
  const current = await getBKTParams(pool, userId, conceptId);
  const result  = updateBKT(current, correct);

  await saveBKTParams(pool, userId, conceptId, result.paramsAfter);

  // Sync to legacy concept_mastery table
  await pool.query(
    `INSERT INTO concept_mastery
       (id, user_id, concept_id, course_id, mastery_level, times_studied, times_correct, times_incorrect, struggling, last_studied_at)
     VALUES ($1, $2, $3, $4, $5, 1, $6, $7, $8, NOW())
     ON CONFLICT (user_id, concept_id)
     DO UPDATE SET
       mastery_level    = $5,
       times_studied    = concept_mastery.times_studied + 1,
       times_correct    = concept_mastery.times_correct + $6,
       times_incorrect  = concept_mastery.times_incorrect + $7,
       struggling       = $8,
       last_studied_at  = NOW(),
       updated_at       = NOW()`,
    [
      uuid(), userId, conceptId, courseId,
      result.paramsAfter.pKnow,
      correct ? 1 : 0,
      correct ? 0 : 1,
      result.paramsAfter.pKnow < 0.35,
    ],
  );

  return { ...result, bktParams: result.paramsAfter };
}

/** Return all BKT states for a user (optionally filtered by course). */
export async function getAllBKTParams(
  pool: pg.Pool,
  userId: string,
  courseId?: string,
): Promise<Array<BKTParams & { conceptId: string }>> {
  let query = `
    SELECT b.*, c.course_id as c_course_id
    FROM bkt_params b
    JOIN concepts c ON b.concept_id = c.id
    WHERE b.user_id = $1
  `;
  const params: unknown[] = [userId];

  if (courseId) {
    query += ' AND c.course_id = $2';
    params.push(courseId);
  }

  const result = await pool.query(query, params);
  return result.rows.map((row) => ({
    conceptId:       row.concept_id,
    pKnow:           row.p_know,
    pLearn:          row.p_learn,
    pSlip:           row.p_slip,
    pGuess:          row.p_guess,
    pForget:         row.p_forget,
    lastPracticedAt: row.last_practiced_at ? new Date(row.last_practiced_at) : undefined,
  }));
}
