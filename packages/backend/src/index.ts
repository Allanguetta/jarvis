import Fastify from 'fastify'; // Phase 3: Knowledge Graph
import { env } from './config/env.js';
import corsPlugin from './plugins/cors.js';
import databasePlugin from './plugins/database.js';
import redisPlugin from './plugins/redis.js';
import authPlugin from './plugins/auth.js';
import multipartPlugin from './plugins/multipart.js';
import meilisearchPlugin from './plugins/meilisearch.js';
import storagePlugin from './plugins/storage.js';
import healthRoutes from './routes/health.js';
import documentRoutes from './routes/documents.js';
import sessionRoutes from './routes/sessions.js';
import chatRoutes from './routes/chat.js';

import memoryRoutes from './routes/memory-routes.js';
import searchRoutes from './routes/search-routes.js';
import canvasRoutes from './routes/canvas.js';
import knowledgeGraphRoutes from './routes/knowledge-graph.js';

import courseRoutes from './routes/courses.js';
import studyRoutes from './routes/study.js';
import studyChatRoutes from './routes/study-chat.js';
import retrievalRoutes from './routes/retrieval.js';
import progressRoutes from './routes/progress.js';
import discussionRoutes from './routes/discussions.js';
import adminRoutes from './routes/admin.js';
import adaptiveRoutes from './routes/adaptive.js';
import notesRoutes from './routes/notes.js';
import lessonChatRoutes from './routes/lesson-chat.js';
import exerciseRoutes from './routes/exercises.js';
import teachBackRoutes from './routes/teach-back.js';
import attentionRoutes from './routes/attention.js';
import connectionRoutes from './routes/connections.js';

async function main() {
  const fastify = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      transport: env.NODE_ENV !== 'production'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
    },
    pluginTimeout: 30000,
    bodyLimit: 25 * 1024 * 1024, // 25MB — supports document uploads
  });

  // Plugins
  await fastify.register(corsPlugin);
  await fastify.register(databasePlugin);
  await fastify.register(redisPlugin);
  await fastify.register(authPlugin);
  await fastify.register(multipartPlugin);
  await fastify.register(meilisearchPlugin);
  await fastify.register(storagePlugin);

  // Routes
  await fastify.register(healthRoutes);
  await fastify.register(documentRoutes);
  await fastify.register(sessionRoutes);
  await fastify.register(chatRoutes);

  await fastify.register(memoryRoutes);
  await fastify.register(searchRoutes);
  await fastify.register(canvasRoutes);
  await fastify.register(knowledgeGraphRoutes);

  await fastify.register(courseRoutes);
  await fastify.register(studyRoutes);
  await fastify.register(studyChatRoutes);
  await fastify.register(retrievalRoutes);
  await fastify.register(progressRoutes);
  await fastify.register(discussionRoutes);
  await fastify.register(adminRoutes);
  await fastify.register(adaptiveRoutes);
  await fastify.register(notesRoutes);
  await fastify.register(lessonChatRoutes);
  await fastify.register(exerciseRoutes);
  await fastify.register(teachBackRoutes);
  await fastify.register(attentionRoutes);
  await fastify.register(connectionRoutes);

  // Start
  await fastify.listen({ port: env.PORT, host: '0.0.0.0' });
  fastify.log.info(`JARVIS backend running on port ${env.PORT}`);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
