import pg from 'pg';
import { FastifyInstance } from 'fastify';
import type { SearchResult } from '@jarvis/shared';
import { webSearch } from './tavily.js';
import { recallMemories } from './memory.js';
import { generateEmbedding, toPgVector } from './embeddings.js';

async function searchDocuments(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  query: string,
  limit = 5,
): Promise<SearchResult[]> {
  const embedding = await generateEmbedding(query, fastify);
  if (!embedding) return [];

  const result = await pool.query(
    `SELECT dc.content, dc.chunk_index, d.filename,
            1 - (dc.embedding <=> $3) as similarity
     FROM document_chunks dc
     JOIN documents d ON dc.document_id = d.id
     WHERE dc.user_id = $1 AND dc.embedding IS NOT NULL
     ORDER BY dc.embedding <=> $3
     LIMIT $2`,
    [userId, limit, toPgVector(embedding)],
  );

  return result.rows.map((row: any) => ({
    source: 'document' as const,
    title: row.filename,
    content: row.content,
    score: row.similarity,
  }));
}

export async function unifiedSearch(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  query: string,
  sources?: ('web' | 'memory' | 'document')[],
): Promise<SearchResult[]> {
  const enabledSources = sources || ['web', 'memory', 'document'];

  const tasks: Promise<SearchResult[]>[] = [];

  if (enabledSources.includes('web')) {
    tasks.push(
      webSearch(query, { maxResults: 5 }).then((results) =>
        results.map((r) => ({
          source: 'web' as const,
          title: r.title,
          content: r.content,
          url: r.url,
          score: r.score,
        })),
      ),
    );
  }

  if (enabledSources.includes('memory')) {
    tasks.push(
      recallMemories(pool, fastify, userId, query, 5).then((rows) =>
        rows.map((r: any) => ({
          source: 'memory' as const,
          title: `Memory (${r.memory_type})`,
          content: r.content,
          score: r.similarity,
        })),
      ),
    );
  }

  if (enabledSources.includes('document')) {
    tasks.push(searchDocuments(pool, fastify, userId, query, 5));
  }

  const results = await Promise.all(tasks);
  return results.flat().sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}
