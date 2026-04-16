import { FastifyInstance, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '../config/env.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string | null;
  }
}

// Register clerkPlugin at top level (must be separate so its hooks run first)
async function clerkSetupPlugin(fastify: FastifyInstance) {
  fastify.decorateRequest('userId', null);

  if (!env.CLERK_SECRET_KEY) {
    fastify.log.warn('CLERK_SECRET_KEY not set — running without authentication');
    return;
  }

  const { clerkPlugin } = await import('@clerk/fastify');
  await fastify.register(clerkPlugin, {
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
  });
}

// Auth hook that reads from Clerk (registered after clerkPlugin)
async function authHookPlugin(fastify: FastifyInstance) {
  if (!env.CLERK_SECRET_KEY) return;

  const { getAuth } = await import('@clerk/fastify');

  fastify.addHook('preHandler', async (request: FastifyRequest, reply) => {
    // Skip auth for health endpoint and CORS preflight
    if (request.url === '/api/health') return;
    if (request.method === 'OPTIONS') return;

    try {
      const auth = getAuth(request);
      if (auth?.userId) {
        request.userId = auth.userId;
      } else {
        return reply.status(401).send({ error: 'Unauthorized' });
      }
    } catch (err) {
      fastify.log.error(err, 'Auth verification failed');
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });
}

export const clerkSetup = fp(clerkSetupPlugin);
export const authHook = fp(authHookPlugin);

// Default export for backward compat — registers both in order
async function authPlugin(fastify: FastifyInstance) {
  await fastify.register(clerkSetup);
  await fastify.register(authHook);
}

export default fp(authPlugin);
