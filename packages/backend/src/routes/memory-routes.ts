import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { listMemories, storeMemory, deleteMemory } from '../services/memory.js';
import type { MemoryType } from '@jarvis/shared';

export default async function memoryRoutes(fastify: FastifyInstance) {
  fastify.get('/api/memories', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { type, limit } = request.query as { type?: MemoryType; limit?: string };
    const memories = await listMemories(fastify.pg, userId, type, limit ? parseInt(limit) : undefined);
    return reply.send({ memories });
  });

  fastify.post('/api/memories', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { content, memoryType, metadata } = request.body as {
      content: string;
      memoryType: MemoryType;
      metadata?: Record<string, unknown>;
    };

    if (!content || !memoryType) {
      return reply.code(400).send({ error: 'content and memoryType are required' });
    }

    const memory = await storeMemory(fastify.pg, fastify, userId, content, memoryType, metadata);
    return reply.send(memory);
  });

  fastify.delete('/api/memories/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const deleted = await deleteMemory(fastify.pg, id, userId);
    if (!deleted) return reply.code(404).send({ error: 'Memory not found' });
    return reply.send({ success: true });
  });
}
