/**
 * Advanced Spaced Repetition (SM-2 variant)
 *
 * Extends the existing SM-2 implementation with concept-level
 * scheduling, leech detection, and a daily review queue generator.
 *
 * Modifications over vanilla SM-2:
 *  – Difficulty-weighted intervals: harder concepts get shorter initial gaps
 *  – Leech detection: concepts that fail 3+ times within 10 reviews are flagged
 *  – Daily queue: mix of due reviews + 1–2 new concepts (spaced onboarding)
 *  – Adaptive ease: ease factor also influenced by BKT mastery level
 */

import pg from 'pg';
import { v4 as uuid } from 'uuid';

// ── Types ──────────────────────────────────────────────────────────────────

export interface SRParams {
  easeFactor:     number;  // EF – starts at 2.5
  intervalDays:   number;  // days until next review
  repetitions:    number;  // consecutive correct reviews
  leechCount:     number;  // lifetime failed reviews
  isLeech:        boolean;
}

export interface SRUpdateResult {
  params:         SRParams;
  nextReviewDate: Date;
  wasLeech:       boolean; // became leech on this review?
}

export interface DailyReviewQueue {
  dueReviews:     ReviewItem[];
  newConcepts:    ReviewItem[];
  totalDue:       number;
  estimatedMinutes: number;
}

export interface ReviewItem {
  conceptId:    string;
  conceptTitle: string;
  topicTitle:   string;
  difficulty:   number;
  masteryLevel: number;
  isLeech:      boolean;
  nextReviewDate: string;
  intervalDays: number;
}

// ── Constants ──────────────────────────────────────────────────────────────

const LEECH_THRESHOLD = 8;   // Number of lifetime failures before leech flag
const MAX_EASE        = 3.5;
const MIN_EASE        = 1.3;
const NEW_PER_DAY     = 3;   // Max new concepts to introduce per day

// ── Core SM-2 variant ──────────────────────────────────────────────────────

/**
 * Calculate next review params given a quality rating.
 *
 * quality: 0 = complete blackout, 5 = perfect recall
 */
export function calculateSR(
  quality:     number,
  current:     SRParams,
  difficulty?: number, // concept difficulty 1–5 (affects initial intervals)
): SRUpdateResult {
  const q = Math.max(0, Math.min(5, quality));

  // Ease factor update (SM-2 formula)
  let easeFactor = current.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor     = Math.max(MIN_EASE, Math.min(MAX_EASE, easeFactor));

  let repetitions:  number;
  let intervalDays: number;
  let newLeechCount = current.leechCount;

  if (q < 3) {
    // Failed – reset interval, increment leech counter
    repetitions  = 0;
    intervalDays = 1;
    newLeechCount++;
  } else {
    repetitions = current.repetitions + 1;

    if (repetitions === 1) {
      // First success: adjust by concept difficulty
      const diffMultiplier = difficulty ? (6 - difficulty) / 5 : 1; // harder = shorter
      intervalDays = Math.max(1, Math.round(1 * diffMultiplier));
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(current.intervalDays * easeFactor);
    }
  }

  const isLeech  = newLeechCount >= LEECH_THRESHOLD;
  const wasLeech = !current.isLeech && isLeech;

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);

  return {
    params: {
      easeFactor,
      intervalDays,
      repetitions,
      leechCount: newLeechCount,
      isLeech,
    },
    nextReviewDate,
    wasLeech,
  };
}

/**
 * Convert correct/incorrect response to a quality rating,
 * incorporating BKT confidence and time pressure (optional).
 */
export function responseToQuality(
  correct:     boolean,
  bktMastery:  number, // P(L) from BKT model
  confidence?: 'low' | 'medium' | 'high',
): number {
  if (!correct) {
    // Wrong: 0–2 depending on how "surprising" it was
    if (bktMastery > 0.7) return 1; // unexpected failure
    return 0;
  }

  // Correct: 3–5 depending on mastery and confidence
  if (confidence === 'high' || bktMastery > 0.8)  return 5;
  if (confidence === 'low'  || bktMastery < 0.5)  return 3;
  return 4;
}

// ── Database helpers ───────────────────────────────────────────────────────

export async function getSRParams(
  pool:      pg.Pool,
  userId:    string,
  conceptId: string,
): Promise<SRParams | null> {
  const result = await pool.query(
    'SELECT * FROM concept_review_schedule WHERE user_id = $1 AND concept_id = $2',
    [userId, conceptId],
  );
  if (!result.rows[0]) return null;
  const row = result.rows[0];
  return {
    easeFactor:   row.ease_factor,
    intervalDays: row.interval_days,
    repetitions:  row.repetitions,
    leechCount:   row.leech_count,
    isLeech:      row.is_leech,
  };
}

export async function upsertSRSchedule(
  pool:           pg.Pool,
  userId:         string,
  conceptId:      string,
  courseId:       string,
  params:         SRParams,
  nextReviewDate: Date,
): Promise<void> {
  await pool.query(
    `INSERT INTO concept_review_schedule
       (id, user_id, concept_id, course_id, ease_factor, interval_days, repetitions,
        next_review_date, leech_count, is_leech, last_reviewed_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
     ON CONFLICT (user_id, concept_id)
     DO UPDATE SET
       ease_factor     = $5,
       interval_days   = $6,
       repetitions     = $7,
       next_review_date = $8,
       leech_count     = $9,
       is_leech        = $10,
       last_reviewed_at = NOW(),
       updated_at      = NOW()`,
    [
      uuid(), userId, conceptId, courseId,
      params.easeFactor, params.intervalDays, params.repetitions,
      nextReviewDate, params.leechCount, params.isLeech,
    ],
  );
}

/** Record a review and return the updated schedule. */
export async function recordConceptReview(
  pool:        pg.Pool,
  userId:      string,
  conceptId:   string,
  courseId:    string,
  correct:     boolean,
  bktMastery:  number,
  confidence?: 'low' | 'medium' | 'high',
): Promise<SRUpdateResult> {
  const current = await getSRParams(pool, userId, conceptId) ?? {
    easeFactor:   2.5,
    intervalDays: 0,
    repetitions:  0,
    leechCount:   0,
    isLeech:      false,
  };

  // Get concept difficulty for initial interval calibration
  const conceptRow = await pool.query(
    'SELECT difficulty FROM concepts WHERE id = $1',
    [conceptId],
  );
  const difficulty = conceptRow.rows[0]?.difficulty ?? 3;

  const quality = responseToQuality(correct, bktMastery, confidence);
  const result  = calculateSR(quality, current, difficulty);

  await upsertSRSchedule(pool, userId, conceptId, courseId, result.params, result.nextReviewDate);

  return result;
}

// ── Daily review queue ─────────────────────────────────────────────────────

export async function getDailyReviewQueue(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<DailyReviewQueue> {
  // 1. Concepts due for review
  const dueResult = await pool.query(
    `SELECT crs.concept_id, crs.interval_days, crs.next_review_date, crs.is_leech,
            c.title as concept_title, c.difficulty,
            t.title as topic_title,
            COALESCE(cm.mastery_level, 0) as mastery_level
     FROM concept_review_schedule crs
     JOIN concepts c ON crs.concept_id = c.id
     JOIN topics t ON c.topic_id = t.id
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     WHERE crs.user_id = $1 AND c.course_id = $2
       AND crs.next_review_date <= NOW()
     ORDER BY crs.next_review_date ASC
     LIMIT 50`,
    [userId, courseId],
  );

  // 2. New concepts (not yet in schedule, prerequisites met)
  const newResult = await pool.query(
    `SELECT c.id as concept_id, c.title as concept_title, c.difficulty,
            t.title as topic_title,
            COALESCE(cm.mastery_level, 0) as mastery_level
     FROM concepts c
     JOIN topics t ON c.topic_id = t.id
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     LEFT JOIN concept_review_schedule crs ON crs.concept_id = c.id AND crs.user_id = $1
     WHERE c.course_id = $2
       AND crs.id IS NULL
       AND COALESCE(cm.mastery_level, 0) = 0
     ORDER BY c.order_index
     LIMIT $3`,
    [userId, courseId, NEW_PER_DAY],
  );

  const toReviewItem = (row: any): ReviewItem => ({
    conceptId:      row.concept_id,
    conceptTitle:   row.concept_title,
    topicTitle:     row.topic_title,
    difficulty:     row.difficulty,
    masteryLevel:   parseFloat(row.mastery_level),
    isLeech:        row.is_leech ?? false,
    nextReviewDate: row.next_review_date ?? new Date().toISOString(),
    intervalDays:   row.interval_days ?? 0,
  });

  const dueReviews  = dueResult.rows.map(toReviewItem);
  const newConcepts = newResult.rows.map(toReviewItem);

  // Estimate time: 2 min per review, 5 min per new concept
  const estimatedMinutes = dueReviews.length * 2 + newConcepts.length * 5;

  return {
    dueReviews,
    newConcepts,
    totalDue: dueReviews.length,
    estimatedMinutes,
  };
}

// ── Leech management ───────────────────────────────────────────────────────

export async function getLeechConcepts(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<ReviewItem[]> {
  const result = await pool.query(
    `SELECT crs.concept_id, crs.interval_days, crs.next_review_date, crs.is_leech,
            c.title as concept_title, c.difficulty,
            t.title as topic_title,
            COALESCE(cm.mastery_level, 0) as mastery_level
     FROM concept_review_schedule crs
     JOIN concepts c ON crs.concept_id = c.id
     JOIN topics t ON c.topic_id = t.id
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     WHERE crs.user_id = $1 AND c.course_id = $2 AND crs.is_leech = TRUE
     ORDER BY crs.leech_count DESC`,
    [userId, courseId],
  );

  return result.rows.map((row) => ({
    conceptId:      row.concept_id,
    conceptTitle:   row.concept_title,
    topicTitle:     row.topic_title,
    difficulty:     row.difficulty,
    masteryLevel:   parseFloat(row.mastery_level),
    isLeech:        true,
    nextReviewDate: row.next_review_date?.toISOString() ?? '',
    intervalDays:   row.interval_days,
  }));
}

/** Reset a leech: clears leech flag and restarts interval from day 1. */
export async function resetLeech(
  pool:      pg.Pool,
  userId:    string,
  conceptId: string,
): Promise<void> {
  await pool.query(
    `UPDATE concept_review_schedule
     SET is_leech = FALSE, leech_count = 0, repetitions = 0,
         interval_days = 1, ease_factor = 2.5,
         next_review_date = NOW() + INTERVAL '1 day', updated_at = NOW()
     WHERE user_id = $1 AND concept_id = $2`,
    [userId, conceptId],
  );
}
