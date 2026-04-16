/**
 * Item Response Theory (IRT) – 3-Parameter Logistic Model (3PL)
 *
 * Models the probability that a student of ability θ answers an item
 * correctly, given item parameters:
 *
 *   P(correct | θ) = c + (1 – c) / (1 + exp(–a · (θ – b)))
 *
 *   b  – difficulty    (logit scale; 0 = average, ±3 covers most items)
 *   a  – discrimination (how sharply the item distinguishes abilities; 0.5–2)
 *   c  – pseudo-guessing lower asymptote (e.g. 0.25 for 4-choice MCQ)
 *
 * Ability estimation uses Newton-Raphson maximum likelihood.
 * Item selection for CAT uses Fisher information maximisation.
 */

import pg from 'pg';
import { v4 as uuid } from 'uuid';

// ── Types ──────────────────────────────────────────────────────────────────

export interface IRTParams {
  difficulty:     number;  // b
  discrimination: number;  // a
  guessing:       number;  // c
}

export interface AbilityEstimate {
  theta: number;   // ability estimate (logit scale)
  se:    number;   // standard error
}

export interface IRTResponse {
  correct: boolean;
  params:  IRTParams;
}

// ── 3PL core ──────────────────────────────────────────────────────────────

/** P(correct | θ, a, b, c) */
export function irtP(theta: number, item: IRTParams): number {
  const { difficulty: b, discrimination: a, guessing: c } = item;
  return c + (1 - c) / (1 + Math.exp(-a * (theta - b)));
}

/**
 * Fisher information at ability θ for a single item.
 * High information = item is most diagnostic at that ability level.
 */
export function fisherInfo(theta: number, item: IRTParams): number {
  const p = irtP(theta, item);
  const q = 1 - p;
  const { discrimination: a, guessing: c } = item;
  // Guard against extreme probabilities
  if (p <= 0 || q <= 0) return 0;
  return (a ** 2 * (p - c) ** 2) / ((1 - c) ** 2 * p * q);
}

/**
 * Estimate student ability using maximum likelihood (Newton-Raphson).
 * Returns (θ̂, SE) where SE = 1 / √∑I(θ̂).
 */
export function estimateAbility(
  responses: IRTResponse[],
  initialTheta = 0,
  maxIterations = 50,
  tolerance = 0.001,
): AbilityEstimate {
  if (responses.length === 0) return { theta: 0, se: 2 };

  // Edge cases: all correct or all incorrect – bounded estimate
  const allCorrect   = responses.every((r) => r.correct);
  const allIncorrect = responses.every((r) => !r.correct);
  if (allCorrect)   initialTheta = Math.min(3, initialTheta + 1);
  if (allIncorrect) initialTheta = Math.max(-3, initialTheta - 1);

  let theta = initialTheta;

  for (let iter = 0; iter < maxIterations; iter++) {
    let firstDeriv  = 0;
    let secondDeriv = 0;

    for (const { correct, params } of responses) {
      const p     = irtP(theta, params);
      const q     = 1 - p;
      const pStar = (p - params.guessing) / (1 - params.guessing); // rescaled
      const { discrimination: a } = params;

      if (p <= 0 || q <= 0) continue;

      firstDeriv  += a * pStar * (correct ? q / p : -1);
      secondDeriv -= a ** 2 * pStar * (pStar + (correct ? q / p : 1) * (1 - pStar));
    }

    if (Math.abs(secondDeriv) < 1e-10) break;

    const delta = -firstDeriv / secondDeriv;
    theta      += delta;
    theta       = Math.max(-4, Math.min(4, theta));

    if (Math.abs(delta) < tolerance) break;
  }

  // SE from accumulated Fisher information
  const totalInfo = responses.reduce((s, { params }) => s + fisherInfo(theta, params), 0);
  const se        = totalInfo > 0 ? 1 / Math.sqrt(totalInfo) : 2;

  return { theta, se };
}

/**
 * Compute the item difficulty b that targets a given success probability
 * for a student of ability θ.
 *
 *   targetP = c + (1-c)/(1 + exp(-a(θ - b)))
 *   ⟹  b = θ + ln((1-c)/(targetP-c) - 1) / a
 */
export function targetDifficulty(
  theta: number,
  targetSuccessRate = 0.70,
  discrimination   = 1.0,
  guessing         = 0.25,
): number {
  const adjusted = (targetSuccessRate - guessing) / (1 - guessing);
  if (adjusted <= 0 || adjusted >= 1) return theta;
  const ratio = (1 - adjusted) / adjusted;
  return theta + Math.log(ratio) / discrimination;
}

/**
 * Given a set of available items (with IRT params) and a current ability
 * estimate, return items sorted by Fisher information (highest first).
 * Used for maximum-information item selection in CAT.
 */
export function rankByInformation(
  theta:         number,
  items:         Array<{ id: string; params: IRTParams }>,
  excludeIds:    Set<string> = new Set(),
): Array<{ id: string; params: IRTParams; info: number }> {
  return items
    .filter((item) => !excludeIds.has(item.id))
    .map((item) => ({ ...item, info: fisherInfo(theta, item.params) }))
    .sort((a, b) => b.info - a.info);
}

// ── Auto-calibration ───────────────────────────────────────────────────────

/**
 * Simple online Rasch-model update for item difficulty.
 * Adjusts b upward when students get it right and downward when wrong.
 * (Full EM calibration would require batching all data; this is the
 *  lightweight streaming variant suitable for a production system.)
 */
export function updateItemDifficulty(
  current:      IRTParams,
  correct:      boolean,
  studentTheta: number,
  learningRate  = 0.02,
): IRTParams {
  const expectedP = irtP(studentTheta, current);
  const actualP   = correct ? 1 : 0;
  // Gradient: item is easier than expected if student answered correctly
  const delta = learningRate * (expectedP - actualP);
  return {
    ...current,
    difficulty:    current.difficulty + delta,
    responseCount: ((current as any).responseCount ?? 0) + 1,
  } as IRTParams;
}

// ── Database helpers ───────────────────────────────────────────────────────

export const DEFAULT_IRT_PARAMS: IRTParams = {
  difficulty:     0,
  discrimination: 1,
  guessing:       0.25,
};

export async function getIRTParams(
  pool: pg.Pool,
  questionId: string,
): Promise<IRTParams> {
  const result = await pool.query(
    'SELECT * FROM irt_params WHERE question_id = $1',
    [questionId],
  );
  if (result.rows.length === 0) return { ...DEFAULT_IRT_PARAMS };
  const row = result.rows[0];
  return {
    difficulty:     row.difficulty,
    discrimination: row.discrimination,
    guessing:       row.guessing,
  };
}

export async function saveIRTParams(
  pool: pg.Pool,
  questionId: string,
  params: IRTParams,
  responseCount: number,
): Promise<void> {
  await pool.query(
    `INSERT INTO irt_params (id, question_id, difficulty, discrimination, guessing, response_count, calibrated, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
     ON CONFLICT (question_id)
     DO UPDATE SET
       difficulty     = $3,
       discrimination = $4,
       guessing       = $5,
       response_count = $6,
       calibrated     = $7,
       updated_at     = NOW()`,
    [
      uuid(), questionId,
      params.difficulty, params.discrimination, params.guessing,
      responseCount,
      responseCount >= 30,
    ],
  );
}

/** Update IRT params after a student response (online calibration). */
export async function recordResponseAndUpdateIRT(
  pool: pg.Pool,
  questionId: string,
  correct: boolean,
  studentTheta: number,
): Promise<IRTParams> {
  const current   = await getIRTParams(pool, questionId);
  const countRow  = await pool.query(
    'SELECT response_count FROM irt_params WHERE question_id = $1',
    [questionId],
  );
  const count = countRow.rows[0]?.response_count ?? 0;

  // Only calibrate after 5+ responses to avoid noise from first few
  const updated = count >= 5
    ? updateItemDifficulty(current, correct, studentTheta)
    : current;

  await saveIRTParams(pool, questionId, updated, count + 1);
  return updated;
}

/** Get IRT params for all questions in a course, keyed by question id. */
export async function getCourseIRTParams(
  pool: pg.Pool,
  courseId: string,
): Promise<Map<string, IRTParams>> {
  const result = await pool.query(
    `SELECT ip.* FROM irt_params ip
     JOIN questions q ON ip.question_id = q.id
     WHERE q.course_id = $1`,
    [courseId],
  );

  const map = new Map<string, IRTParams>();
  for (const row of result.rows) {
    map.set(row.question_id, {
      difficulty:     row.difficulty,
      discrimination: row.discrimination,
      guessing:       row.guessing,
    });
  }
  return map;
}

/** Seed default IRT params for all questions in a course that lack them. */
export async function seedCourseIRTParams(
  pool: pg.Pool,
  courseId: string,
): Promise<number> {
  const questions = await pool.query(
    `SELECT id, difficulty FROM questions WHERE course_id = $1`,
    [courseId],
  );

  let seeded = 0;
  for (const q of questions.rows) {
    const exists = await pool.query(
      'SELECT 1 FROM irt_params WHERE question_id = $1',
      [q.id],
    );
    if (exists.rows.length === 0) {
      // Map existing 1–5 difficulty scale to logit scale (–2 to +2)
      const b = (q.difficulty - 3) * 0.8;
      await saveIRTParams(pool, q.id, { difficulty: b, discrimination: 1.0, guessing: 0.25 }, 0);
      seeded++;
    }
  }
  return seeded;
}
