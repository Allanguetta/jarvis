import pg from 'pg';
import { FastifyInstance } from 'fastify';
import { generateEmbedding, toPgVector } from './embeddings.js';
import type { MemoryType } from '@jarvis/shared';

export async function storeMemory(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  content: string,
  memoryType: MemoryType,
  metadata?: Record<string, unknown>,
): Promise<{ id: string }> {
  const embedding = await generateEmbedding(content, fastify);
  const embeddingStr = embedding ? toPgVector(embedding) : null;

  const result = await pool.query(
    `INSERT INTO memories (user_id, content, memory_type, metadata, embedding)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [userId, content, memoryType, JSON.stringify(metadata || {}), embeddingStr],
  );
  return result.rows[0];
}

export async function recallMemories(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  query: string,
  limit = 5,
) {
  const embedding = await generateEmbedding(query, fastify);
  if (!embedding) {
    // Fallback to text search if no embeddings available
    const result = await pool.query(
      `SELECT id, content, memory_type, metadata, created_at
       FROM memories WHERE user_id = $1
       ORDER BY created_at DESC LIMIT $2`,
      [userId, limit],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT id, content, memory_type, metadata, created_at,
            1 - (embedding <=> $3) as similarity
     FROM memories
     WHERE user_id = $1 AND embedding IS NOT NULL
     ORDER BY embedding <=> $3
     LIMIT $2`,
    [userId, limit, toPgVector(embedding)],
  );
  return result.rows;
}

export async function listMemories(
  pool: pg.Pool,
  userId: string,
  type?: MemoryType,
  limit = 50,
) {
  if (type) {
    const result = await pool.query(
      `SELECT id, content, memory_type, metadata, created_at
       FROM memories WHERE user_id = $1 AND memory_type = $2
       ORDER BY created_at DESC LIMIT $3`,
      [userId, type, limit],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT id, content, memory_type, metadata, created_at
     FROM memories WHERE user_id = $1
     ORDER BY created_at DESC LIMIT $2`,
    [userId, limit],
  );
  return result.rows;
}

export async function deleteMemory(
  pool: pg.Pool,
  memoryId: string,
  userId: string,
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM memories WHERE id = $1 AND user_id = $2`,
    [memoryId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}
