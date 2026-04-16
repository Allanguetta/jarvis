import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getOrCreateProfile } from '../services/gamification.js';
import { getCourseMasteryStats } from '../services/concept-mastery.js';

export default async function progressRoutes(fastify: FastifyInstance) {
  // Get user profile
  fastify.get('/api/progress/profile', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const profile = await getOrCreateProfile(fastify.pg, userId);
    return profile;
  });

  // Get course progress
  fastify.get('/api/progress/course/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const course = await fastify.pg.query(
      'SELECT * FROM courses WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    const [mastery, topics, sessions] = await Promise.all([
      getCourseMasteryStats(fastify.pg, userId, id),
      fastify.pg.query(
        'SELECT * FROM topics WHERE course_id = $1 ORDER BY order_index',
        [id]
      ),
      fastify.pg.query(
        `SELECT COUNT(*) as total_sessions,
          COALESCE(SUM(duration_seconds), 0) as total_seconds,
          COALESCE(SUM(xp_earned), 0) as total_xp
        FROM study_sessions WHERE course_id = $1 AND user_id = $2`,
        [id, userId]
      ),
    ]);

    return {
      course: course.rows[0],
      mastery,
      topics: topics.rows,
      stats: sessions.rows[0],
    };
  });

  // Get overall stats
  fastify.get('/api/progress/stats', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;

    const [profile, coursesResult, sessionsResult, heatmap] = await Promise.all([
      getOrCreateProfile(fastify.pg, userId),
      fastify.pg.query(
        `SELECT COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'active') as active,
          COUNT(*) FILTER (WHERE status = 'completed') as completed
        FROM courses WHERE user_id = $1`,
        [userId]
      ),
      fastify.pg.query(
        `SELECT COUNT(*) as total_sessions,
          COALESCE(SUM(duration_seconds), 0) as total_seconds,
          COALESCE(SUM(questions_answered), 0) as total_questions,
          COALESCE(SUM(questions_correct), 0) as total_correct
        FROM study_sessions WHERE user_id = $1`,
        [userId]
      ),
      fastify.pg.query(
        `SELECT started_at::date as day, COALESCE(SUM(duration_seconds), 0) as seconds
         FROM study_sessions WHERE user_id = $1 AND started_at >= NOW() - INTERVAL '7 days'
         GROUP BY started_at::date ORDER BY day`,
        [userId]
      ),
    ]);

    return {
      profile,
      courses: coursesResult.rows[0] ?? { total: '0', active: '0', completed: '0' },
      sessions: sessionsResult.rows[0] ?? { total_sessions: '0', total_seconds: '0', total_questions: '0', total_correct: '0' },
      weeklyHeatmap: heatmap.rows,
    };
  });

  // Get XP history
  fastify.get('/api/progress/xp-history', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { limit } = request.query as { limit?: string };

    const result = await fastify.pg.query(
      'SELECT * FROM xp_ledger WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
      [userId, parseInt(limit || '50')]
    );

    return result.rows;
  });

  // Update profile settings
  fastify.patch('/api/progress/profile', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { dailyGoalMinutes, timezone, displayName } = request.body as {
      dailyGoalMinutes?: number;
      timezone?: string;
      displayName?: string;
    };

    await getOrCreateProfile(fastify.pg, userId);

    const updates: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (dailyGoalMinutes !== undefined) {
      updates.push(`daily_goal_minutes = $${paramIdx++}`);
      values.push(dailyGoalMinutes);
    }
    if (timezone) {
      updates.push(`timezone = $${paramIdx++}`);
      values.push(timezone);
    }
    if (displayName !== undefined) {
      updates.push(`display_name = $${paramIdx++}`);
      values.push(displayName);
    }

    if (updates.length === 0) return reply.code(400).send({ error: 'No updates provided' });

    updates.push(`updated_at = NOW()`);
    values.push(userId);

    const result = await fastify.pg.query(
      `UPDATE user_profiles SET ${updates.join(', ')} WHERE user_id = $${paramIdx} RETURNING *`,
      values
    );

    return result.rows[0];
  });
}
