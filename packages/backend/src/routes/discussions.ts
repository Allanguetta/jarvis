import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';

export default async function discussionRoutes(fastify: FastifyInstance) {
  // List discussions for a concept
  fastify.get('/api/lessons/:conceptId/discussions', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const discussions = await fastify.pg.query(
      `SELECT ld.*, up.display_name
       FROM lesson_discussions ld
       LEFT JOIN user_profiles up ON ld.user_id = up.user_id
       WHERE ld.concept_id = $1
       ORDER BY ld.created_at ASC`,
      [conceptId]
    );

    return { discussions: discussions.rows };
  });

  // Create a discussion message
  fastify.post('/api/lessons/:conceptId/discussions', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };
    const { content, parentId } = request.body as { content: string; parentId?: string };

    if (!content?.trim()) return reply.code(400).send({ error: 'Content is required' });

    const id = uuid();
    const result = await fastify.pg.query(
      `INSERT INTO lesson_discussions (id, concept_id, user_id, content, parent_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, conceptId, userId, content.trim(), parentId || null]
    );

    return result.rows[0];
  });
}
