import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { XP_REWARDS } from '@jarvis/shared';
import { generateExercisesForConcept, getExercisesForTopic } from '../services/exercise-generator.js';
import { awardXP } from '../services/gamification.js';
import { updateMastery } from '../services/concept-mastery.js';

export default async function exerciseRoutes(fastify: FastifyInstance) {
  // Generate exercises for a concept/lesson
  fastify.get('/api/exercises/concept/:conceptId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    try {
      const exercises = await generateExercisesForConcept(fastify.pg, conceptId, userId);
      return { exercises };
    } catch (err) {
      fastify.log.error(err, 'Failed to generate exercises');
      return reply.code(500).send({ error: 'Failed to generate exercises' });
    }
  });

  // Get all exercises for a topic (all concepts in topic)
  fastify.get('/api/exercises/topic/:topicId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { topicId } = request.params as { topicId: string };

    try {
      const results = await getExercisesForTopic(fastify.pg, topicId, userId);
      return { results };
    } catch (err) {
      fastify.log.error(err, 'Failed to generate topic exercises');
      return reply.code(500).send({ error: 'Failed to generate exercises' });
    }
  });

  // Submit exercise result — track XP and mastery
  fastify.post('/api/exercises/complete', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId, courseId, exerciseId, passed, finalScore, maxScore } = request.body as {
      conceptId: string;
      courseId: string;
      exerciseId: string;
      passed: boolean;
      finalScore: number;
      maxScore: number;
    };

    try {
      // Update mastery based on pass/fail
      const masteryResult = await updateMastery(fastify.pg, userId, conceptId, courseId, passed);

      // Award XP for completing an exercise
      let xpEarned = 0;
      if (passed) {
        xpEarned = XP_REWARDS.QUIZ_CORRECT;
        await awardXP(fastify.pg, userId, xpEarned, 'Exercise completed', 'exercise', exerciseId);
      }

      return {
        xpEarned,
        passed,
        masteryDelta: masteryResult.delta,
        finalScore,
        maxScore,
      };
    } catch (err) {
      fastify.log.error(err, 'Failed to record exercise completion');
      return reply.code(500).send({ error: 'Failed to record exercise completion' });
    }
  });
}
