import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';
import { XP_REWARDS } from '@jarvis/shared';
import { evaluateTeachBack } from '../services/teach-back-evaluator.js';
import { awardXP } from '../services/gamification.js';

// Reuse from lesson-chat — extract lesson text
function lessonToText(concept: any): string {
  const parts: string[] = [];
  if (concept.explanation) parts.push(concept.explanation);
  const blocks = concept.content_blocks
    ? (typeof concept.content_blocks === 'string' ? JSON.parse(concept.content_blocks) : concept.content_blocks)
    : null;
  if (blocks && Array.isArray(blocks)) {
    for (const block of blocks) {
      if (block.type === 'text' && block.content) parts.push(block.content);
      else if (block.type === 'key_term' && block.term && block.definition) parts.push(`${block.term}: ${block.definition}`);
      else if (block.type === 'callout' && block.content) parts.push(block.content);
    }
  }
  const keyPoints = concept.key_points
    ? (typeof concept.key_points === 'string' ? JSON.parse(concept.key_points) : concept.key_points)
    : null;
  if (keyPoints && Array.isArray(keyPoints)) parts.push(keyPoints.join('\n'));
  return parts.join('\n\n').slice(0, 6000);
}

export default async function teachBackRoutes(fastify: FastifyInstance) {
  // ── GET past attempts ─────────────────────────────────────────────────────
  fastify.get('/api/lessons/:conceptId/teach-back', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const result = await fastify.pg.query(
      `SELECT * FROM teach_back_attempts
       WHERE user_id = $1 AND concept_id = $2
       ORDER BY created_at DESC LIMIT 10`,
      [userId, conceptId]
    );

    return { attempts: result.rows };
  });

  // ── POST submit explanation for evaluation ────────────────────────────────
  fastify.post('/api/lessons/:conceptId/teach-back', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };
    const { explanation } = request.body as { explanation: string };

    if (!explanation || explanation.trim().length < 20) {
      return reply.code(400).send({ error: 'Explanation must be at least 20 characters.' });
    }

    // Fetch concept
    const conceptResult = await fastify.pg.query(
      `SELECT c.*, t.title as topic_title, t.course_id
       FROM concepts c JOIN topics t ON c.topic_id = t.id
       WHERE c.id = $1 AND (c.user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = c.course_id
           AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );

    if (conceptResult.rows.length === 0) {
      return reply.code(404).send({ error: 'Lesson not found' });
    }

    const concept = conceptResult.rows[0];
    const lessonContent = lessonToText(concept);
    const keyPoints = concept.key_points
      ? (typeof concept.key_points === 'string' ? JSON.parse(concept.key_points) : concept.key_points)
      : [];

    // Evaluate
    const evaluation = await evaluateTeachBack(
      concept.title,
      lessonContent,
      keyPoints,
      explanation.trim(),
    );

    // Save attempt
    const id = uuid();
    await fastify.pg.query(
      `INSERT INTO teach_back_attempts
       (id, user_id, concept_id, course_id, explanation, accuracy_score, completeness_score, clarity_score, overall_score, feedback, misconceptions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id, userId, conceptId, concept.course_id || concept.topic_course_id,
        explanation.trim(),
        evaluation.accuracy, evaluation.completeness, evaluation.clarity, evaluation.overallScore,
        evaluation.feedback, JSON.stringify(evaluation.misconceptions),
      ]
    );

    // Award XP based on score
    let xpEarned = 0;
    const TEACH_BACK_COMPLETED = (XP_REWARDS as any).TEACH_BACK_COMPLETED || 30;
    const TEACH_BACK_PERFECT = (XP_REWARDS as any).TEACH_BACK_PERFECT || 50;

    if (evaluation.overallScore >= 90) {
      xpEarned = TEACH_BACK_PERFECT;
      await awardXP(fastify.pg, userId, xpEarned, 'Perfect teach-back explanation', 'teach_back', conceptId);
    } else if (evaluation.overallScore >= 40) {
      xpEarned = Math.round(TEACH_BACK_COMPLETED * (evaluation.overallScore / 100));
      await awardXP(fastify.pg, userId, xpEarned, 'Teach-back explanation', 'teach_back', conceptId);
    }

    return {
      id,
      ...evaluation,
      xpEarned,
    };
  });
}
