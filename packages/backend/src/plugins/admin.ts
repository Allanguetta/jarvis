import { FastifyRequest, FastifyReply } from 'fastify';
import { env } from '../config/env.js';

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  const adminIds = env.ADMIN_USER_IDS.split(',').map(s => s.trim()).filter(Boolean);
  if (!request.userId || !adminIds.includes(request.userId)) {
    return reply.code(403).send({ error: 'Admin access required' });
  }
}
