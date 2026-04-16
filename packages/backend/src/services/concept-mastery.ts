import pg from 'pg';
import { v4 as uuid } from 'uuid';
import type { ConceptMastery } from '@jarvis/shared';

const EMA_ALPHA = 0.3; // Exponential moving average weight for new results
const STRUGGLING_THRESHOLD = 0.3;

export async function updateMastery(
  pool: pg.Pool,
  userId: string,
  conceptId: string,
  courseId: string,
  correct: boolean,
): Promise<{ mastery: number; delta: number; struggling: boolean }> {
  // Get or create mastery record
  let result = await pool.query(
    'SELECT * FROM concept_mastery WHERE user_id = $1 AND concept_id = $2',
    [userId, conceptId]
  );

  const newValue = correct ? 1.0 : 0.0;

  if (result.rows.length === 0) {
    const mastery = newValue;
    const struggling = mastery < STRUGGLING_THRESHOLD;
    await pool.query(
      `INSERT INTO concept_mastery (id, user_id, concept_id, course_id, mastery_level, times_studied, times_correct, times_incorrect, struggling, last_studied_at)
       VALUES ($1, $2, $3, $4, $5, 1, $6, $7, $8, NOW())`,
      [uuid(), userId, conceptId, courseId, mastery, correct ? 1 : 0, correct ? 0 : 1, struggling]
    );
    return { mastery, delta: mastery, struggling };
  }

  const current = result.rows[0];
  const oldMastery = current.mastery_level;
  const newMastery = EMA_ALPHA * newValue + (1 - EMA_ALPHA) * oldMastery;
  const struggling = newMastery < STRUGGLING_THRESHOLD;

  await pool.query(
    `UPDATE concept_mastery SET
      mastery_level = $1,
      times_studied = times_studied + 1,
      times_correct = times_correct + $2,
      times_incorrect = times_incorrect + $3,
      struggling = $4,
      last_studied_at = NOW(),
      updated_at = NOW()
    WHERE id = $5`,
    [newMastery, correct ? 1 : 0, correct ? 0 : 1, struggling, current.id]
  );

  return { mastery: newMastery, delta: newMastery - oldMastery, struggling };
}

export async function getStrugglingConcepts(
  pool: pg.Pool,
  userId: string,
  courseId?: string,
  limit: number = 10,
): Promise<ConceptMastery[]> {
  let query = `
    SELECT cm.*, c.title as concept_title, c.topic_id
    FROM concept_mastery cm
    JOIN concepts c ON cm.concept_id = c.id
    WHERE cm.user_id = $1 AND cm.struggling = TRUE
  `;
  const params: any[] = [userId];

  if (courseId) {
    query += ' AND cm.course_id = $2';
    params.push(courseId);
  }

  query += ' ORDER BY cm.mastery_level ASC LIMIT $' + (params.length + 1);
  params.push(limit);

  const result = await pool.query(query, params);
  return result.rows;
}

export async function getCourseMasteryStats(
  pool: pg.Pool,
  userId: string,
  courseId: string,
): Promise<{ avgMastery: number; totalConcepts: number; mastered: number; struggling: number }> {
  const result = await pool.query(
    `SELECT
      COALESCE(AVG(mastery_level), 0) as avg_mastery,
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE mastery_level >= 0.8) as mastered,
      COUNT(*) FILTER (WHERE struggling = TRUE) as struggling
    FROM concept_mastery WHERE user_id = $1 AND course_id = $2`,
    [userId, courseId]
  );

  const row = result.rows[0];
  return {
    avgMastery: parseFloat(row.avg_mastery),
    totalConcepts: parseInt(row.total),
    mastered: parseInt(row.mastered),
    struggling: parseInt(row.struggling),
  };
}
