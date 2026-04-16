/**
 * Adaptive Engine API Routes
 *
 * POST /api/adaptive/response                  – Record exercise response, return BKT update
 * GET  /api/adaptive/next/:courseId            – Get next recommended concept
 * GET  /api/adaptive/review-queue/:courseId    – Today's spaced repetition queue
 * GET  /api/adaptive/knowledge-map/:courseId   – Full knowledge state
 * POST /api/adaptive/quiz/start                – Start a CAT adaptive quiz
 * POST /api/adaptive/quiz/:sessionId/answer    – Submit answer, get next question
 * GET  /api/adaptive/quiz/:sessionId           – Get session state
 * GET  /api/adaptive/analytics/student/:courseId – Full student analytics
 * GET  /api/adaptive/analytics/class/:courseId   – Class-wide analytics
 * POST /api/adaptive/prerequisites             – Set concept prerequisites
 * POST /api/adaptive/prerequisites/infer/:courseId – Auto-infer from order
 * POST /api/adaptive/sr/review                 – Record concept-level SR review
 * GET  /api/adaptive/leeches/:courseId         – Get leech concepts
 * POST /api/adaptive/leeches/:conceptId/reset  – Reset a leech
 * POST /api/adaptive/irt/seed/:courseId        – Seed IRT params for a course
 * GET  /api/adaptive/recommendations/:courseId/:conceptId – Content recommendations
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  recordResponseAndUpdateBKT,
  getNextConcept,
  getDailyReviewQueue,
  buildKnowledgeMap,
  startAdaptiveQuiz,
  recordAnswer,
  selectNextItem,
  getSessionState,
  getStudentAnalytics,
  getClassAnalytics,
  setPrerequisites,
  inferPrerequisitesFromOrder,
  recordConceptReview,
  getLeechConcepts,
  resetLeech,
  seedCourseIRTParams,
  getContentRecommendations,
  getLeeches,
} from '../services/adaptive/index.js';

export default async function adaptiveRoutes(fastify: FastifyInstance) {

  // ── Record exercise response ────────────────────────────────────────────
  fastify.post('/api/adaptive/response', async (
    request: FastifyRequest<{ Body: {
      conceptId:  string;
      courseId:   string;
      questionId?: string;
      correct:    boolean;
    }}>,
    reply: FastifyReply,
  ) => {
    const userId = request.userId!;
    const { conceptId, courseId, correct, questionId } = request.body;

    const result = await recordResponseAndUpdateBKT(
      fastify.pg, userId, conceptId, courseId, correct,
    );

    // Update IRT if questionId provided
    if (questionId) {
      const { recordResponseAndUpdateIRT } = await import('../services/adaptive/irt.js');
      await recordResponseAndUpdateIRT(fastify.pg, questionId, correct, result.bktParams.pKnow * 4 - 2);
    }

    return {
      mastery:        result.bktParams.pKnow,
      masteryDelta:   result.masteryDelta,
      predictedScore: result.predictedCorrect,
      isStruggling:   result.bktParams.pKnow < 0.35,
    };
  });

  // ── Next recommended concept ────────────────────────────────────────────
  fastify.get('/api/adaptive/next/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId   = request.userId!;
    const { courseId } = request.params;

    const next = await getNextConcept(fastify.pg, userId, courseId);
    if (!next) return reply.code(404).send({ error: 'No concepts found' });
    return next;
  });

  // ── Daily review queue ──────────────────────────────────────────────────
  fastify.get('/api/adaptive/review-queue/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId = request.userId!;
    const { courseId } = request.params;
    return getDailyReviewQueue(fastify.pg, userId, courseId);
  });

  // ── Knowledge map ────────────────────────────────────────────────────────
  fastify.get('/api/adaptive/knowledge-map/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId = request.userId!;
    const { courseId } = request.params;
    return buildKnowledgeMap(fastify.pg, userId, courseId);
  });

  // ── Start CAT quiz ───────────────────────────────────────────────────────
  fastify.post('/api/adaptive/quiz/start', async (
    request: FastifyRequest<{ Body: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId   = request.userId!;
    const { courseId } = request.body;

    const session  = await startAdaptiveQuiz(fastify.pg, userId, courseId);
    const firstItem = await selectNextItem(fastify.pg, session);

    return { session, nextItem: firstItem };
  });

  // ── Answer CAT question ──────────────────────────────────────────────────
  fastify.post('/api/adaptive/quiz/:sessionId/answer', async (
    request: FastifyRequest<{
      Params: { sessionId: string };
      Body:   { questionId: string; correct: boolean };
    }>,
    reply: FastifyReply,
  ) => {
    const { sessionId } = request.params;
    const { questionId, correct } = request.body;

    const { session, next } = await recordAnswer(fastify.pg, sessionId, questionId, correct);
    return { session, next };
  });

  // ── Get CAT session state ────────────────────────────────────────────────
  fastify.get('/api/adaptive/quiz/:sessionId', async (
    request: FastifyRequest<{ Params: { sessionId: string } }>,
    reply:   FastifyReply,
  ) => {
    const state = await getSessionState(fastify.pg, request.params.sessionId);
    if (!state) return reply.code(404).send({ error: 'Session not found' });
    return state;
  });

  // ── Student analytics ────────────────────────────────────────────────────
  fastify.get('/api/adaptive/analytics/student/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId = request.userId!;
    const { courseId } = request.params;
    return getStudentAnalytics(fastify.pg, userId, courseId);
  });

  // ── Class analytics ──────────────────────────────────────────────────────
  fastify.get('/api/adaptive/analytics/class/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const { courseId } = request.params;
    return getClassAnalytics(fastify.pg, courseId);
  });

  // ── Set prerequisites ────────────────────────────────────────────────────
  fastify.post('/api/adaptive/prerequisites', async (
    request: FastifyRequest<{
      Body: {
        courseId:        string;
        conceptId:       string;
        prerequisiteIds: string[];
      }
    }>,
    reply: FastifyReply,
  ) => {
    const { courseId, conceptId, prerequisiteIds } = request.body;
    await setPrerequisites(fastify.pg, courseId, conceptId, prerequisiteIds);
    return { success: true };
  });

  // ── Auto-infer prerequisites ─────────────────────────────────────────────
  fastify.post('/api/adaptive/prerequisites/infer/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const { courseId } = request.params;
    const count = await inferPrerequisitesFromOrder(fastify.pg, courseId);
    return { inserted: count };
  });

  // ── SR review for a concept ──────────────────────────────────────────────
  fastify.post('/api/adaptive/sr/review', async (
    request: FastifyRequest<{
      Body: {
        conceptId:  string;
        courseId:   string;
        correct:    boolean;
        confidence?: 'low' | 'medium' | 'high';
      }
    }>,
    reply: FastifyReply,
  ) => {
    const userId = request.userId!;
    const { conceptId, courseId, correct, confidence } = request.body;

    // Get current mastery for quality calculation
    const masteryRow = await fastify.pg.query(
      'SELECT mastery_level FROM concept_mastery WHERE user_id = $1 AND concept_id = $2',
      [userId, conceptId],
    );
    const mastery = masteryRow.rows[0]?.mastery_level ?? 0.5;

    const result = await recordConceptReview(
      fastify.pg, userId, conceptId, courseId, correct, mastery, confidence,
    );

    return {
      nextReviewDate: result.nextReviewDate,
      intervalDays:   result.params.intervalDays,
      easeFactor:     result.params.easeFactor,
      isLeech:        result.params.isLeech,
      wasLeech:       result.wasLeech,
    };
  });

  // ── Get leeches ──────────────────────────────────────────────────────────
  fastify.get('/api/adaptive/leeches/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId = request.userId!;
    const { courseId } = request.params;
    const leeches = await getLeechConcepts(fastify.pg, userId, courseId);
    return { leeches };
  });

  // ── Reset a leech ────────────────────────────────────────────────────────
  fastify.post('/api/adaptive/leeches/:conceptId/reset', async (
    request: FastifyRequest<{ Params: { conceptId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId = request.userId!;
    await resetLeech(fastify.pg, userId, request.params.conceptId);
    return { success: true };
  });

  // ── Seed IRT params for a course ─────────────────────────────────────────
  fastify.post('/api/adaptive/irt/seed/:courseId', async (
    request: FastifyRequest<{ Params: { courseId: string } }>,
    reply:   FastifyReply,
  ) => {
    const { courseId } = request.params;
    const seeded = await seedCourseIRTParams(fastify.pg, courseId);
    return { seeded };
  });

  // ── Get single question (for CAT UI) ────────────────────────────────────
  fastify.get('/api/adaptive/question/:questionId', async (
    request: FastifyRequest<{ Params: { questionId: string } }>,
    reply:   FastifyReply,
  ) => {
    const { questionId } = request.params;
    const result = await fastify.pg.query(
      'SELECT id, question_text, question_type, options, correct_answer, explanation, difficulty FROM questions WHERE id = $1',
      [questionId],
    );
    if (!result.rows[0]) return reply.code(404).send({ error: 'Question not found' });
    return result.rows[0];
  });

  // ── Content recommendations ──────────────────────────────────────────────
  fastify.get('/api/adaptive/recommendations/:courseId/:conceptId', async (
    request: FastifyRequest<{ Params: { courseId: string; conceptId: string } }>,
    reply:   FastifyReply,
  ) => {
    const userId = request.userId!;
    const { courseId, conceptId } = request.params;

    const masteryRow = await fastify.pg.query(
      'SELECT mastery_level FROM concept_mastery WHERE user_id = $1 AND concept_id = $2',
      [userId, conceptId],
    );
    const mastery = masteryRow.rows[0]?.mastery_level ?? 0;

    const recommendations = await getContentRecommendations(
      fastify.pg, userId, courseId, conceptId, mastery,
    );
    return { recommendations };
  });
}
