import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { MeiliSearch } from 'meilisearch';
import { env } from '../config/env.js';

declare module 'fastify' {
  interface FastifyInstance {
    meili: MeiliSearch | null;
  }
}

async function meilisearchPlugin(fastify: FastifyInstance) {
  if (!env.MEILISEARCH_URL) {
    fastify.decorate('meili', null);
    fastify.log.warn('Meilisearch not configured — full-text search disabled');
    return;
  }

  try {
    const client = new MeiliSearch({
      host: env.MEILISEARCH_URL,
      apiKey: env.MEILISEARCH_API_KEY || undefined,
    });

    // Test connection
    await client.health();
    fastify.log.info('Meilisearch connected');

    // Initialize indexes
    const indexConfigs = [
      {
        uid: 'memories',
        searchableAttributes: ['content', 'summary'],
        filterableAttributes: ['userId', 'memoryType'],
      },
      {
        uid: 'documents',
        searchableAttributes: ['content', 'filename'],
        filterableAttributes: ['userId'],
      },
      {
        uid: 'canvas_nodes',
        searchableAttributes: ['label', 'content'],
        filterableAttributes: ['userId', 'canvasId', 'nodeType'],
      },
      {
        uid: 'courses',
        searchableAttributes: ['title', 'description', 'learning_goal'],
        filterableAttributes: ['is_public', 'status', 'experience_level'],
        sortableAttributes: ['enrollment_count', 'created_at'],
      },
    ];

    for (const config of indexConfigs) {
      try {
        await client.createIndex(config.uid, { primaryKey: 'id' });
      } catch {
        // Index may already exist
      }
      const index = client.index(config.uid);
      await index.updateSearchableAttributes(config.searchableAttributes);
      await index.updateFilterableAttributes(config.filterableAttributes);
      if ('sortableAttributes' in config) {
        await index.updateSortableAttributes((config as any).sortableAttributes);
      }
    }

    // Backfill public courses into Meilisearch
    if (fastify.pg) {
      try {
        const { rows: publicCourses } = await fastify.pg.query(
          "SELECT id, title, description, learning_goal, experience_level, source_type, is_public, status, cover_color, COALESCE(enrollment_count, 0) as enrollment_count, created_at FROM courses WHERE is_public = TRUE AND status = 'active'"
        );
        if (publicCourses.length > 0) {
          await client.index('courses').addDocuments(publicCourses);
        }
      } catch {
        // Backfill non-fatal — table may not exist yet on first run
      }
    }

    fastify.decorate('meili', client);
  } catch (err) {
    fastify.log.warn(err, 'Meilisearch connection failed — full-text search disabled');
    fastify.decorate('meili', null);
  }
}

export default fp(meilisearchPlugin);
