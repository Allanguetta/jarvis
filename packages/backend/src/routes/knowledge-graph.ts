import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  getFullGraph,
  getEntityStats,
  getEntityNeighbors,
  searchEntitiesByText,
  searchEntities,
  updateEntity,
  deleteEntity,
  deleteRelationship,
  getEntitySources,
} from '../services/knowledge-graph.js';
import { generateEmbedding, toPgVector } from '../services/embeddings.js';

export default async function knowledgeGraphRoutes(fastify: FastifyInstance) {
  // Get full graph
  fastify.get('/api/knowledge-graph', async (request: FastifyRequest) => {
    const userId = request.userId!;
    const { limit } = request.query as { limit?: string };
    const graph = await getFullGraph(fastify.pg, userId, limit ? parseInt(limit, 10) : 200);
    return graph;
  });

  // Get stats
  fastify.get('/api/knowledge-graph/stats', async (request: FastifyRequest) => {
    const userId = request.userId!;
    return getEntityStats(fastify.pg, userId);
  });

  // Get entity neighbors
  fastify.get('/api/knowledge-graph/entities/:id/neighbors', async (request: FastifyRequest) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const { depth } = request.query as { depth?: string };
    return getEntityNeighbors(fastify.pg, userId, id, depth ? parseInt(depth, 10) : 1);
  });

  // Get entity sources
  fastify.get('/api/knowledge-graph/entities/:id/sources', async (request: FastifyRequest) => {
    const { id } = request.params as { id: string };
    const sources = await getEntitySources(fastify.pg, id);
    return { sources };
  });

  // Search entities (semantic + text)
  fastify.post('/api/knowledge-graph/search', async (request: FastifyRequest) => {
    const userId = request.userId!;
    const { query } = request.body as { query: string };

    // Try semantic search first, fall back to text
    const embedding = await generateEmbedding(query, fastify);
    if (embedding) {
      const entities = await searchEntities(fastify.pg, userId, embedding, 10);
      return { entities };
    }

    const entities = await searchEntitiesByText(fastify.pg, userId, query, 10);
    return { entities };
  });

  // Update entity
  fastify.patch('/api/knowledge-graph/entities/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const body = request.body as { name?: string; description?: string; entity_type?: string };

    const entity = await updateEntity(fastify.pg, userId, id, body as any);
    if (!entity) {
      return reply.status(404).send({ error: 'Entity not found' });
    }
    return { entity };
  });

  // Delete entity
  fastify.delete('/api/knowledge-graph/entities/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const deleted = await deleteEntity(fastify.pg, userId, id);
    if (!deleted) {
      return reply.status(404).send({ error: 'Entity not found' });
    }
    return { success: true };
  });

  // Delete relationship
  fastify.delete('/api/knowledge-graph/relationships/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const deleted = await deleteRelationship(fastify.pg, userId, id);
    if (!deleted) {
      return reply.status(404).send({ error: 'Relationship not found' });
    }
    return { success: true };
  });
}
