import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';

export default async function attentionRoutes(fastify: FastifyInstance) {
  // ── GET settings ──────────────────────────────────────────────────────────
  fastify.get('/api/attention/settings', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;

    let result = await fastify.pg.query(
      'SELECT * FROM attention_settings WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      // Create defaults
      await fastify.pg.query(
        `INSERT INTO attention_settings (id, user_id) VALUES ($1, $2)`,
        [uuid(), userId]
      );
      result = await fastify.pg.query('SELECT * FROM attention_settings WHERE user_id = $1', [userId]);
    }

    return result.rows[0];
  });

  // ── PATCH settings ────────────────────────────────────────────────────────
  fastify.patch('/api/attention/settings', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const updates = request.body as {
      session_limit_minutes?: number;
      break_duration_minutes?: number;
      daily_limit_minutes?: number;
      break_reminder_enabled?: boolean;
      daily_done_screen_enabled?: boolean;
    };

    // Ensure row exists
    const existing = await fastify.pg.query('SELECT id FROM attention_settings WHERE user_id = $1', [userId]);
    if (existing.rows.length === 0) {
      await fastify.pg.query('INSERT INTO attention_settings (id, user_id) VALUES ($1, $2)', [uuid(), userId]);
    }

    const setClauses: string[] = [];
    const params: any[] = [userId];
    let paramIdx = 2;

    if (updates.session_limit_minutes !== undefined) {
      setClauses.push(`session_limit_minutes = $${paramIdx++}`);
      params.push(Math.max(5, Math.min(120, updates.session_limit_minutes)));
    }
    if (updates.break_duration_minutes !== undefined) {
      setClauses.push(`break_duration_minutes = $${paramIdx++}`);
      params.push(Math.max(1, Math.min(30, updates.break_duration_minutes)));
    }
    if (updates.daily_limit_minutes !== undefined) {
      setClauses.push(`daily_limit_minutes = $${paramIdx++}`);
      params.push(Math.max(15, Math.min(480, updates.daily_limit_minutes)));
    }
    if (updates.break_reminder_enabled !== undefined) {
      setClauses.push(`break_reminder_enabled = $${paramIdx++}`);
      params.push(updates.break_reminder_enabled);
    }
    if (updates.daily_done_screen_enabled !== undefined) {
      setClauses.push(`daily_done_screen_enabled = $${paramIdx++}`);
      params.push(updates.daily_done_screen_enabled);
    }

    if (setClauses.length === 0) return reply.code(400).send({ error: 'No updates provided' });

    setClauses.push('updated_at = NOW()');

    await fastify.pg.query(
      `UPDATE attention_settings SET ${setClauses.join(', ')} WHERE user_id = $1`,
      params
    );

    const result = await fastify.pg.query('SELECT * FROM attention_settings WHERE user_id = $1', [userId]);
    return result.rows[0];
  });

  // ── POST heartbeat (called every 60s during active study) ─────────────────
  fastify.post('/api/attention/heartbeat', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const today = new Date().toISOString().split('T')[0];

    // Get or create today's tracking row
    let tracking = await fastify.pg.query(
      'SELECT * FROM session_time_tracking WHERE user_id = $1 AND tracking_date = $2',
      [userId, today]
    );

    if (tracking.rows.length === 0) {
      await fastify.pg.query(
        `INSERT INTO session_time_tracking (id, user_id, tracking_date, total_active_seconds, session_count, last_activity_at)
         VALUES ($1, $2, $3, 0, 1, NOW())`,
        [uuid(), userId, today]
      );
      tracking = await fastify.pg.query(
        'SELECT * FROM session_time_tracking WHERE user_id = $1 AND tracking_date = $2',
        [userId, today]
      );
    }

    const row = tracking.rows[0];

    // Check if this is a new session (>5 min gap since last heartbeat)
    const lastActivity = row.last_activity_at ? new Date(row.last_activity_at) : null;
    const now = new Date();
    const isNewSession = !lastActivity || (now.getTime() - lastActivity.getTime()) > 5 * 60 * 1000;
    const increment = isNewSession ? 0 : 60; // Don't count first heartbeat

    await fastify.pg.query(
      `UPDATE session_time_tracking SET
        total_active_seconds = total_active_seconds + $1,
        session_count = session_count + $2,
        last_activity_at = NOW(),
        updated_at = NOW()
       WHERE user_id = $3 AND tracking_date = $4`,
      [increment, isNewSession ? 1 : 0, userId, today]
    );

    // Get settings
    let settings = await fastify.pg.query('SELECT * FROM attention_settings WHERE user_id = $1', [userId]);
    if (settings.rows.length === 0) {
      await fastify.pg.query('INSERT INTO attention_settings (id, user_id) VALUES ($1, $2)', [uuid(), userId]);
      settings = await fastify.pg.query('SELECT * FROM attention_settings WHERE user_id = $1', [userId]);
    }
    const s = settings.rows[0];

    const activeSecondsToday = row.total_active_seconds + increment;
    const activeMinutesToday = Math.floor(activeSecondsToday / 60);

    // Calculate session duration since last break or session start
    const sessionSeconds = isNewSession ? 0 : increment;
    // We approximate session minutes from continuous heartbeats
    // Get seconds since last break_count change (simplified: use last_activity tracking)
    const sessionMinutes = isNewSession ? 0 : Math.floor(activeSecondsToday / 60) % s.session_limit_minutes;

    const shouldBreak = s.break_reminder_enabled && sessionMinutes >= s.session_limit_minutes - 1 && sessionMinutes > 0;
    const shouldStop = s.daily_done_screen_enabled && activeMinutesToday >= s.daily_limit_minutes;

    return {
      shouldBreak,
      shouldStop,
      activeMinutesToday,
      sessionMinutes,
      dailyLimitMinutes: s.daily_limit_minutes,
      sessionLimitMinutes: s.session_limit_minutes,
      breakDurationMinutes: s.break_duration_minutes,
    };
  });

  // ── POST break taken ──────────────────────────────────────────────────────
  fastify.post('/api/attention/break-taken', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const today = new Date().toISOString().split('T')[0];

    await fastify.pg.query(
      `UPDATE session_time_tracking SET break_count = break_count + 1, updated_at = NOW()
       WHERE user_id = $1 AND tracking_date = $2`,
      [userId, today]
    );

    return { success: true };
  });

  // ── GET report ────────────────────────────────────────────────────────────
  fastify.get('/api/attention/report', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;

    // Last 7 days
    const result = await fastify.pg.query(
      `SELECT tracking_date, total_active_seconds, session_count, break_count
       FROM session_time_tracking
       WHERE user_id = $1 AND tracking_date >= CURRENT_DATE - INTERVAL '7 days'
       ORDER BY tracking_date DESC`,
      [userId]
    );

    const days = result.rows;
    const totalSeconds = days.reduce((sum: number, d: any) => sum + (d.total_active_seconds || 0), 0);
    const totalSessions = days.reduce((sum: number, d: any) => sum + (d.session_count || 0), 0);
    const totalBreaks = days.reduce((sum: number, d: any) => sum + (d.break_count || 0), 0);

    return {
      days,
      weekSummary: {
        totalMinutes: Math.floor(totalSeconds / 60),
        totalSessions,
        totalBreaks,
        avgMinutesPerDay: days.length > 0 ? Math.floor(totalSeconds / 60 / days.length) : 0,
      },
    };
  });
}
