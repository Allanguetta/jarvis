import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { unifiedSearch } from '../services/search.js';

export default async function searchRoutes(fastify: FastifyInstance) {
  fastify.post('/api/search', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { query, sources } = request.body as {
      query: string;
      sources?: ('web' | 'memory' | 'document')[];
    };

    if (!query) {
      return reply.code(400).send({ error: 'query is required' });
    }

    const results = await unifiedSearch(fastify.pg, fastify, userId, query, sources);
    return reply.send({ results });
  });
}
