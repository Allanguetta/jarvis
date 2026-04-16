import OpenAI from 'openai';
import { FastifyInstance } from 'fastify';
import { env } from '../config/env.js';

const EMBEDDING_MODEL = 'text-embedding-3-small';
const EMBEDDING_DIMENSIONS = 1536;
const CACHE_TTL = 86400; // 24 hours

let openaiClient: OpenAI | null = null;

function getClient(): OpenAI | null {
  if (!env.OPENAI_API_KEY) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }
  return openaiClient;
}

/**
 * Generate embedding for a single text string.
 * Returns null if OpenAI key is not configured.
 */
export async function generateEmbedding(
  text: string,
  fastify: FastifyInstance,
): Promise<number[] | null> {
  const client = getClient();
  if (!client) return null;

  // Check Redis cache
  const cacheKey = `emb:${Buffer.from(text.slice(0, 500)).toString('base64url')}`;
  try {
    const cached = await fastify.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch {
    // Redis unavailable, proceed without cache
  }

  const response = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
    dimensions: EMBEDDING_DIMENSIONS,
  });

  const embedding = response.data[0].embedding;

  // Cache in Redis
  try {
    await fastify.redis.set(cacheKey, JSON.stringify(embedding), 'EX', CACHE_TTL);
  } catch {
    // Cache failure is non-critical
  }

  return embedding;
}

/**
 * Generate embeddings for multiple texts in a single API call.
 */
export async function generateEmbeddings(
  texts: string[],
  fastify: FastifyInstance,
): Promise<(number[] | null)[]> {
  const client = getClient();
  if (!client || texts.length === 0) return texts.map(() => null);

  // Check cache for each text
  const results: (number[] | null)[] = new Array(texts.length).fill(null);
  const uncachedIndices: number[] = [];
  const uncachedTexts: string[] = [];

  for (let i = 0; i < texts.length; i++) {
    const cacheKey = `emb:${Buffer.from(texts[i].slice(0, 500)).toString('base64url')}`;
    try {
      const cached = await fastify.redis.get(cacheKey);
      if (cached) {
        results[i] = JSON.parse(cached);
        continue;
      }
    } catch {
      // proceed
    }
    uncachedIndices.push(i);
    uncachedTexts.push(texts[i]);
  }

  if (uncachedTexts.length === 0) return results;

  // Batch API call
  const response = await client.embeddings.create({
    model: EMBEDDING_MODEL,
    input: uncachedTexts,
    dimensions: EMBEDDING_DIMENSIONS,
  });

  for (let j = 0; j < response.data.length; j++) {
    const embedding = response.data[j].embedding;
    const originalIndex = uncachedIndices[j];
    results[originalIndex] = embedding;

    // Cache result
    const cacheKey = `emb:${Buffer.from(uncachedTexts[j].slice(0, 500)).toString('base64url')}`;
    try {
      await fastify.redis.set(cacheKey, JSON.stringify(embedding), 'EX', CACHE_TTL);
    } catch {
      // non-critical
    }
  }

  return results;
}

/**
 * Convert embedding array to pgvector INSERT format string.
 */
export function toPgVector(embedding: number[]): string {
  return `[${embedding.join(',')}]`;
}

export { EMBEDDING_DIMENSIONS };
