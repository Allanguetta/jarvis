import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';
import { generateRetrievalPrompts } from '../services/retrieval-generator.js';
import { evaluateRetrievalResponses } from '../services/retrieval-evaluator.js';

export default async function retrievalRoutes(fastify: FastifyInstance) {
  // Generate prompts for a topic + create an empty session
  fastify.post('/api/retrieval/generate/:topicId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { topicId } = request.params as { topicId: string };

    // Get courseId from topic
    const topicResult = await fastify.pg.query('SELECT course_id FROM topics WHERE id = $1', [topicId]);
    if (topicResult.rows.length === 0) {
      return reply.code(404).send({ error: 'Topic not found' });
    }
    const courseId = topicResult.rows[0].course_id;

    const promptSet = await generateRetrievalPrompts(fastify.pg, topicId, courseId, userId);

    // Create a new session
    const sessionId = uuid();
    await fastify.pg.query(
      `INSERT INTO retrieval_sessions (id, user_id, topic_id, course_id, prompt_set_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [sessionId, userId, topicId, courseId, promptSet.id]
    );

    return { promptSet, sessionId };
  });

  // Submit responses and get AI evaluation
  fastify.post('/api/retrieval/evaluate', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { sessionId, responses } = request.body as {
      sessionId: string;
      responses: Array<{ promptId: string; text: string }>;
    };

    if (!sessionId || !responses?.length) {
      return reply.code(400).send({ error: 'sessionId and responses are required' });
    }

    const result = await evaluateRetrievalResponses(fastify.pg, sessionId, responses, userId);
    return result;
  });

  // Get due retrieval sessions
  fastify.get('/api/retrieval/due', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { courseId, limit } = request.query as { courseId?: string; limit?: string };

    let query = `
      SELECT rs.*, t.title as topic_title, c.title as course_title
      FROM retrieval_sessions rs
      JOIN topics t ON rs.topic_id = t.id
      JOIN courses c ON rs.course_id = c.id
      WHERE rs.user_id = $1
        AND rs.next_practice_date <= NOW()
        AND rs.completed_at IS NOT NULL
    `;
    const params: any[] = [userId];

    if (courseId) {
      query += ` AND rs.course_id = $${params.length + 1}`;
      params.push(courseId);
    }

    query += ` ORDER BY rs.next_practice_date ASC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit || '20'));

    const result = await fastify.pg.query(query, params);
    return result.rows;
  });

  // Get retrieval stats
  fastify.get('/api/retrieval/stats', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { courseId } = request.query as { courseId?: string };

    let query = `
      SELECT
        COUNT(*) FILTER (WHERE completed_at IS NOT NULL) as total_sessions,
        COALESCE(AVG(total_coverage) FILTER (WHERE completed_at IS NOT NULL), 0) as avg_coverage,
        COUNT(*) FILTER (WHERE next_practice_date <= NOW() AND completed_at IS NOT NULL) as due_count
      FROM retrieval_sessions WHERE user_id = $1
    `;
    const params: any[] = [userId];

    if (courseId) {
      query += ' AND course_id = $2';
      params.push(courseId);
    }

    const result = await fastify.pg.query(query, params);
    const row = result.rows[0];

    return {
      totalSessions: parseInt(row.total_sessions),
      avgCoverage: Math.round(parseFloat(row.avg_coverage)),
      dueCount: parseInt(row.due_count),
    };
  });
}
