import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  createSession,
  getSession,
  listSessions,
  deleteSession,
} from '../services/session.js';

export default async function sessionRoutes(fastify: FastifyInstance) {
  fastify.post('/api/sessions', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { title } = (request.body as { title?: string }) || {};
    const session = await createSession(fastify.pg, userId, title);
    return reply.send(session);
  });

  fastify.get('/api/sessions', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { limit } = request.query as { limit?: string };
    const sessions = await listSessions(fastify.pg, userId, limit ? parseInt(limit) : undefined);
    return reply.send({ sessions });
  });

  fastify.get('/api/sessions/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const session = await getSession(fastify.pg, id, userId);
    if (!session) return reply.code(404).send({ error: 'Session not found' });
    return reply.send(session);
  });

  fastify.delete('/api/sessions/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const deleted = await deleteSession(fastify.pg, id, userId);
    if (!deleted) return reply.code(404).send({ error: 'Session not found' });
    return reply.send({ success: true });
  });
}
