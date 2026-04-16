/**
 * AdaptiveQuiz – Computerized Adaptive Testing (CAT)
 *
 * Algorithm:
 *  1. Start at θ̂ = 0 (average ability), SE = 2.0
 *  2. Select the item that maximises Fisher information at current θ̂
 *  3. Administer item; record response
 *  4. Update θ̂ using maximum likelihood estimation (see irt.ts)
 *  5. Terminate when:
 *       – SE(θ̂) < SE_THRESHOLD (confident enough), or
 *       – MAX_ITEMS administered
 *
 * Reports final ability estimate with a 95 % confidence interval.
 */

import pg from 'pg';
import { v4 as uuid } from 'uuid';
import {
  IRTParams,
  IRTResponse,
  estimateAbility,
  fisherInfo,
  getIRTParams,
  recordResponseAndUpdateIRT,
  DEFAULT_IRT_PARAMS,
} from './irt.js';

// ── Constants ──────────────────────────────────────────────────────────────

const SE_THRESHOLD = 0.35;   // Stop when SE falls below this value
const MAX_ITEMS    = 30;     // Hard cap on number of items
const MIN_ITEMS    = 5;      // Minimum before early termination is allowed

// ── Types ──────────────────────────────────────────────────────────────────

export interface AdaptiveSessionState {
  sessionId:      string;
  userId:         string;
  courseId:       string;
  status:         'active' | 'completed' | 'abandoned';
  thetaEstimate:  number;
  thetaSE:        number;
  itemsAdministered: AdministeredItem[];
  terminationReason?: string;
  finalAbility?:  number;
  finalCILower?:  number;
  finalCIUpper?:  number;
}

export interface AdministeredItem {
  questionId:   string;
  conceptId:    string;
  correct:      boolean;
  irtParams:    IRTParams;
  thetaBefore:  number;
  thetaAfter:   number;
  seBefore:     number;
  seAfter:      number;
  info:         number;
  answeredAt:   string;
}

export interface NextQuestionResult {
  questionId:   string;
  conceptId:    string;
  itemNumber:   number;
  thetaEstimate: number;
  thetaSE:      number;
  expectedP:    number;
}

export interface QuizCompleteResult {
  sessionId:    string;
  ability:      number;
  se:           number;
  ciLower:      number;
  ciUpper:      number;
  itemsCount:   number;
  percentileEstimate: number;
  terminationReason:  string;
  performance:  Array<{ conceptId: string; correct: boolean; difficulty: number }>;
}

// ── Session management ─────────────────────────────────────────────────────

export async function startAdaptiveQuiz(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<AdaptiveSessionState> {
  // Seed IRT params for course if needed (no-op if already seeded)
  const { seedCourseIRTParams } = await import('./irt.js');
  await seedCourseIRTParams(pool, courseId);

  // Start from existing ability estimate
  const abilityRow = await pool.query(
    'SELECT theta, theta_se FROM student_ability WHERE user_id = $1 AND course_id = $2',
    [userId, courseId],
  );
  const theta   = abilityRow.rows[0]?.theta   ?? 0;
  const thetaSE = abilityRow.rows[0]?.theta_se ?? 2;

  const sessionId = uuid();
  await pool.query(
    `INSERT INTO adaptive_quiz_sessions
       (id, user_id, course_id, status, theta_estimate, theta_se, items_administered)
     VALUES ($1, $2, $3, 'active', $4, $5, '[]')`,
    [sessionId, userId, courseId, theta, thetaSE],
  );

  return {
    sessionId,
    userId,
    courseId,
    status:            'active',
    thetaEstimate:     theta,
    thetaSE:           thetaSE,
    itemsAdministered: [],
  };
}

export async function getSessionState(
  pool:      pg.Pool,
  sessionId: string,
): Promise<AdaptiveSessionState | null> {
  const result = await pool.query(
    'SELECT * FROM adaptive_quiz_sessions WHERE id = $1',
    [sessionId],
  );
  if (!result.rows[0]) return null;

  const row = result.rows[0];
  return {
    sessionId:         row.id,
    userId:            row.user_id,
    courseId:          row.course_id,
    status:            row.status,
    thetaEstimate:     row.theta_estimate,
    thetaSE:           row.theta_se,
    itemsAdministered: row.items_administered ?? [],
    terminationReason: row.termination_reason,
    finalAbility:      row.final_ability,
    finalCILower:      row.final_ability_ci_lower,
    finalCIUpper:      row.final_ability_ci_upper,
  };
}

// ── Item selection ─────────────────────────────────────────────────────────

export async function selectNextItem(
  pool:    pg.Pool,
  session: AdaptiveSessionState,
): Promise<NextQuestionResult | QuizCompleteResult> {
  const administered = new Set(session.itemsAdministered.map((i) => i.questionId));
  const count        = session.itemsAdministered.length;

  // Check termination conditions
  if (count >= MIN_ITEMS && session.thetaSE < SE_THRESHOLD) {
    return finalizeSession(pool, session, 'precision_reached');
  }
  if (count >= MAX_ITEMS) {
    return finalizeSession(pool, session, 'max_items_reached');
  }

  // Fetch candidate questions for this course
  const candidates = await pool.query(
    `SELECT q.id, q.concept_id, ip.difficulty, ip.discrimination, ip.guessing
     FROM questions q
     LEFT JOIN irt_params ip ON ip.question_id = q.id
     WHERE q.course_id = $1
       AND q.id != ALL($2)
     LIMIT 100`,
    [session.courseId, administered.size > 0 ? [...administered] : ['_none_']],
  );

  if (candidates.rows.length === 0) {
    return finalizeSession(pool, session, 'no_items_remaining');
  }

  // Select item with maximum Fisher information at current θ̂
  let bestItem  = candidates.rows[0];
  let bestInfo  = -1;

  for (const row of candidates.rows) {
    const params: IRTParams = {
      difficulty:     row.difficulty     ?? 0,
      discrimination: row.discrimination ?? 1,
      guessing:       row.guessing       ?? 0.25,
    };
    const info = fisherInfo(session.thetaEstimate, params);
    if (info > bestInfo) {
      bestInfo = info;
      bestItem = row;
    }
  }

  const params: IRTParams = {
    difficulty:     bestItem.difficulty     ?? 0,
    discrimination: bestItem.discrimination ?? 1,
    guessing:       bestItem.guessing       ?? 0.25,
  };

  const expectedP = params.guessing + (1 - params.guessing) /
    (1 + Math.exp(-params.discrimination * (session.thetaEstimate - params.difficulty)));

  return {
    questionId:    bestItem.id,
    conceptId:     bestItem.concept_id,
    itemNumber:    count + 1,
    thetaEstimate: session.thetaEstimate,
    thetaSE:       session.thetaSE,
    expectedP,
  };
}

// ── Response recording ─────────────────────────────────────────────────────

export async function recordAnswer(
  pool:       pg.Pool,
  sessionId:  string,
  questionId: string,
  correct:    boolean,
): Promise<{ session: AdaptiveSessionState; next: NextQuestionResult | QuizCompleteResult }> {
  const session = await getSessionState(pool, sessionId);
  if (!session || session.status !== 'active') {
    throw new Error('Session not found or already completed');
  }

  const irtParams = await getIRTParams(pool, questionId);
  const thetaBefore = session.thetaEstimate;
  const seBefore    = session.thetaSE;

  // Update IRT params with this response
  await recordResponseAndUpdateIRT(pool, questionId, correct, thetaBefore);

  // Build full response history for MLE
  const questionInfo = await pool.query(
    'SELECT concept_id FROM questions WHERE id = $1',
    [questionId],
  );
  const conceptId = questionInfo.rows[0]?.concept_id ?? '';

  const adminItem: AdministeredItem = {
    questionId,
    conceptId,
    correct,
    irtParams,
    thetaBefore,
    thetaAfter:  thetaBefore, // will update below
    seBefore,
    seAfter:     seBefore,
    info:        fisherInfo(thetaBefore, irtParams),
    answeredAt:  new Date().toISOString(),
  };

  const allItems: AdministeredItem[] = [...session.itemsAdministered, adminItem];

  // Re-estimate ability from full history
  const responses: Array<{ correct: boolean; params: IRTParams }> = allItems.map((item) => ({
    correct: item.correct,
    params:  item.irtParams,
  }));

  const { theta: thetaNew, se: seNew } = estimateAbility(responses, thetaBefore);

  adminItem.thetaAfter = thetaNew;
  adminItem.seAfter    = seNew;

  // Persist updated session
  await pool.query(
    `UPDATE adaptive_quiz_sessions
     SET theta_estimate = $1, theta_se = $2, items_administered = $3
     WHERE id = $4`,
    [thetaNew, seNew, JSON.stringify(allItems), sessionId],
  );

  // Update student ability table
  await pool.query(
    `INSERT INTO student_ability (id, user_id, course_id, theta, theta_se, responses_count, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (user_id, course_id)
     DO UPDATE SET theta = $4, theta_se = $5, responses_count = $6, updated_at = NOW()`,
    [uuid(), session.userId, session.courseId, thetaNew, seNew, allItems.length],
  );

  const updatedSession: AdaptiveSessionState = {
    ...session,
    thetaEstimate:     thetaNew,
    thetaSE:           seNew,
    itemsAdministered: allItems,
  };

  const next = await selectNextItem(pool, updatedSession);
  return { session: updatedSession, next };
}

// ── Session finalisation ───────────────────────────────────────────────────

async function finalizeSession(
  pool:    pg.Pool,
  session: AdaptiveSessionState,
  reason:  string,
): Promise<QuizCompleteResult> {
  const { thetaEstimate: ability, thetaSE: se } = session;
  const ciLower = ability - 1.96 * se;
  const ciUpper = ability + 1.96 * se;

  // Approximate percentile using standard normal CDF
  const percentile = Math.round(normalCDF(ability) * 100);

  await pool.query(
    `UPDATE adaptive_quiz_sessions
     SET status = 'completed', completed_at = NOW(),
         final_ability = $1, final_ability_ci_lower = $2,
         final_ability_ci_upper = $3, termination_reason = $4
     WHERE id = $5`,
    [ability, ciLower, ciUpper, reason, session.sessionId],
  );

  return {
    sessionId:          session.sessionId,
    ability,
    se,
    ciLower,
    ciUpper,
    itemsCount:         session.itemsAdministered.length,
    percentileEstimate: percentile,
    terminationReason:  reason,
    performance:        session.itemsAdministered.map((i) => ({
      conceptId:  i.conceptId,
      correct:    i.correct,
      difficulty: i.irtParams.difficulty,
    })),
  };
}

// ── Utilities ──────────────────────────────────────────────────────────────

/** Approximate standard normal CDF via Abramowitz & Stegun */
function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))));
  return x > 0 ? 1 - p : p;
}

/** Describe ability level in plain language. */
export function describeAbility(theta: number): string {
  if (theta >= 2)     return 'Expert';
  if (theta >= 1)     return 'Advanced';
  if (theta >= 0)     return 'Intermediate';
  if (theta >= -1)    return 'Developing';
  return 'Beginner';
}
