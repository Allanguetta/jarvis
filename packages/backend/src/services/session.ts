import pg from 'pg';
import { randomUUID } from 'crypto';
import type { SearchResult } from '@jarvis/shared';

export async function createSession(
  pool: pg.Pool,
  userId: string,
  title?: string,
): Promise<{ id: string; title: string | null; created_at: string }> {
  const id = randomUUID();
  const result = await pool.query(
    `INSERT INTO sessions (id, user_id, title) VALUES ($1, $2, $3) RETURNING id, title, created_at`,
    [id, userId, title || null],
  );
  return result.rows[0];
}

export async function getSession(
  pool: pg.Pool,
  sessionId: string,
  userId: string,
) {
  const sessionRes = await pool.query(
    `SELECT * FROM sessions WHERE id = $1 AND user_id = $2`,
    [sessionId, userId],
  );
  if (sessionRes.rows.length === 0) return null;

  const messagesRes = await pool.query(
    `SELECT * FROM messages WHERE session_id = $1 ORDER BY created_at ASC`,
    [sessionId],
  );

  return {
    ...sessionRes.rows[0],
    messages: messagesRes.rows,
  };
}

export async function listSessions(
  pool: pg.Pool,
  userId: string,
  limit = 50,
) {
  const result = await pool.query(
    `SELECT id, title, created_at, updated_at FROM sessions
     WHERE user_id = $1 ORDER BY updated_at DESC LIMIT $2`,
    [userId, limit],
  );
  return result.rows;
}

export async function deleteSession(
  pool: pg.Pool,
  sessionId: string,
  userId: string,
): Promise<boolean> {
  await pool.query(`DELETE FROM messages WHERE session_id = $1`, [sessionId]);
  const result = await pool.query(
    `DELETE FROM sessions WHERE id = $1 AND user_id = $2`,
    [sessionId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function storeMessage(
  pool: pg.Pool,
  sessionId: string,
  role: 'user' | 'assistant' | 'system',
  content: string,
  sources?: SearchResult[] | null,
): Promise<{ id: string }> {
  const id = randomUUID();
  const result = await pool.query(
    `INSERT INTO messages (id, session_id, role, content, sources)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [id, sessionId, role, content, sources ? JSON.stringify(sources) : null],
  );
  await pool.query(
    `UPDATE sessions SET updated_at = NOW() WHERE id = $1`,
    [sessionId],
  );
  return result.rows[0];
}

export async function updateSessionTitle(
  pool: pg.Pool,
  sessionId: string,
  userId: string,
  title: string,
): Promise<void> {
  await pool.query(
    `UPDATE sessions SET title = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3`,
    [title, sessionId, userId],
  );
}
