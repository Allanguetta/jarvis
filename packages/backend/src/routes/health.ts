import { FastifyInstance } from 'fastify';
import { HealthResponse } from '@jarvis/shared';

const startTime = Date.now();

export default async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/api/health', async (_request, _reply): Promise<HealthResponse> => {
    let dbOk = false;
    let redisOk = false;

    try {
      await fastify.pg.query('SELECT 1');
      dbOk = true;
    } catch { /* ignore */ }

    try {
      await fastify.redis.ping();
      redisOk = true;
    } catch { /* ignore */ }

    const status = dbOk && redisOk ? 'ok' : dbOk || redisOk ? 'degraded' : 'down';

    return {
      status,
      version: '0.1.0',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      services: { database: dbOk, redis: redisOk },
    };
  });
}
