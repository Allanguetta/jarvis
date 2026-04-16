import pg from 'pg';
import { v4 as uuid } from 'uuid';
import type { DailyPlan } from '@jarvis/shared';
import { getStrugglingConcepts } from './concept-mastery.js';

export async function generateDailyPlan(
  pool: pg.Pool,
  userId: string,
): Promise<DailyPlan> {
  const today = new Date().toISOString().split('T')[0];

  // Check if plan already exists
  const existing = await pool.query(
    'SELECT * FROM daily_plans WHERE user_id = $1 AND plan_date = $2',
    [userId, today]
  );
  if (existing.rows.length > 0) return existing.rows[0];

  // Get user profile for daily_goal_minutes
  const profileResult = await pool.query('SELECT * FROM user_profiles WHERE user_id = $1', [userId]);
  const dailyMinutes = profileResult.rows[0]?.daily_goal_minutes || 15;

  // Get active courses
  const courses = await pool.query(
    "SELECT id FROM courses WHERE user_id = $1 AND status = 'active'",
    [userId]
  );

  // Check yesterday's performance
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const yesterdaySession = await pool.query(
    `SELECT COALESCE(AVG(CASE WHEN questions_answered > 0 THEN questions_correct::float / questions_answered ELSE 0 END), 0.7) as avg_accuracy
     FROM study_sessions WHERE user_id = $1 AND started_at::date = $2::date`,
    [userId, yesterdayStr]
  );
  const yesterdayAccuracy = parseFloat(yesterdaySession.rows[0].avg_accuracy);

  // Get struggling concepts for review
  const struggling = await getStrugglingConcepts(pool, userId, undefined, 5);
  const reviewConcepts = struggling.map(s => s.concept_id);

  // Get next uncompleted concepts
  const targetConcepts: string[] = [];
  let conceptBudget = yesterdayAccuracy < 0.6 ? 2 : yesterdayAccuracy > 0.9 ? 6 : 4;

  for (const course of courses.rows) {
    if (targetConcepts.length >= conceptBudget) break;

    const nextConcepts = await pool.query(
      `SELECT c.id FROM concepts c
       JOIN topics t ON c.topic_id = t.id
       LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
       WHERE c.course_id = $2 AND t.status IN ('available', 'in_progress')
       AND (cm.id IS NULL OR cm.mastery_level < 0.8)
       ORDER BY t.order_index, c.order_index
       LIMIT $3`,
      [userId, course.id, conceptBudget - targetConcepts.length]
    );
    targetConcepts.push(...nextConcepts.rows.map((r: any) => r.id));
  }

  const planId = uuid();
  await pool.query(
    `INSERT INTO daily_plans (id, user_id, plan_date, target_minutes, target_concepts, review_concepts)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [planId, userId, today, dailyMinutes, JSON.stringify(targetConcepts), JSON.stringify(reviewConcepts)]
  );

  const result = await pool.query('SELECT * FROM daily_plans WHERE id = $1', [planId]);
  return result.rows[0];
}

export async function updateDailyPlanProgress(
  pool: pg.Pool,
  userId: string,
  conceptId: string,
): Promise<void> {
  const today = new Date().toISOString().split('T')[0];

  await pool.query(
    `UPDATE daily_plans SET
      completed_concepts = completed_concepts || $1::jsonb,
      status = CASE WHEN status = 'pending' THEN 'in_progress' ELSE status END,
      updated_at = NOW()
    WHERE user_id = $2 AND plan_date = $3`,
    [JSON.stringify([conceptId]), userId, today]
  );
}
