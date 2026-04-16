import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import fastifyRedis from '@fastify/redis';
import { env } from '../config/env.js';

async function redisPlugin(fastify: FastifyInstance) {
  await fastify.register(fastifyRedis, {
    url: env.REDIS_URL,
  });
  fastify.log.info('Redis connected');
}

export default fp(redisPlugin);
