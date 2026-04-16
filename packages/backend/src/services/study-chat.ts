import pg from 'pg';
import { FastifyInstance } from 'fastify';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, STUDY_BUDDY_SYSTEM_PROMPT } from '@jarvis/shared';
import { env } from '../config/env.js';
import { generateEmbedding, toPgVector } from './embeddings.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

interface ChatSource {
  conceptTitle: string;
  chunkPreview: string;
}

export async function* streamStudyChat(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  courseId: string,
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
): AsyncGenerator<{ type: 'delta' | 'sources' | 'done'; data: string | ChatSource[] }> {
  // RAG: find relevant concepts via embedding search
  const embedding = await generateEmbedding(message, fastify);
  let context = '';
  const sources: ChatSource[] = [];

  if (embedding) {
    const conceptResults = await pool.query(
      `SELECT id, title, explanation, key_points
       FROM concepts
       WHERE course_id = $1 AND user_id = $2 AND embedding IS NOT NULL
       ORDER BY embedding <=> $3
       LIMIT 5`,
      [courseId, userId, toPgVector(embedding)]
    );

    for (const row of conceptResults.rows) {
      context += `\n\n## ${row.title}\n${row.explanation}\nKey points: ${JSON.stringify(row.key_points)}`;
      sources.push({ conceptTitle: row.title, chunkPreview: row.explanation.slice(0, 150) });
    }

    // Also search document chunks if available
    const course = await pool.query('SELECT source_refs FROM courses WHERE id = $1', [courseId]);
    const sourceRefs = course.rows[0]?.source_refs || [];
    const docIds = sourceRefs.filter((r: string) => !r.startsWith('http'));

    if (docIds.length > 0) {
      const chunkResults = await pool.query(
        `SELECT content FROM document_chunks
         WHERE user_id = $1 AND document_id = ANY($2) AND embedding IS NOT NULL
         ORDER BY embedding <=> $3
         LIMIT 3`,
        [userId, docIds, toPgVector(embedding)]
      );
      for (const row of chunkResults.rows) {
        context += `\n\n## Source Material\n${row.content}`;
      }
    }
  }

  const systemPrompt = `${STUDY_BUDDY_SYSTEM_PROMPT}

You are helping a student study their course material. Answer their questions using ONLY the following course content as context. If the answer isn't in the context, say so. Cite which concept you're referencing.

Course Context:
${context}`;

  const messages: Anthropic.Messages.MessageParam[] = [
    ...history.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  // Yield sources first
  if (sources.length > 0) {
    yield { type: 'sources', data: sources };
  }

  // Stream response
  const stream = await client.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: 2048,
    system: systemPrompt,
    messages,
  });

  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield { type: 'delta', data: event.delta.text };
    }
  }

  yield { type: 'done', data: '' };
}
