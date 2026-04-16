import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';
import { XP_REWARDS } from '@jarvis/shared';
import { generateDailyPlan, updateDailyPlanProgress } from '../services/study-planner.js';
import { updateMastery } from '../services/concept-mastery.js';
import { awardXP, updateStreak, checkDailyGoal } from '../services/gamification.js';
import { generateLessonDiagram } from '../services/lesson-visuals.js';

export default async function studyRoutes(fastify: FastifyInstance) {
  // Get daily plan
  fastify.get('/api/study/daily-plan', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const plan = await generateDailyPlan(fastify.pg, userId);

    // Enrich with concept details
    if (plan.target_concepts?.length > 0) {
      const allConceptIds = [...(plan.target_concepts || []), ...(plan.review_concepts || [])];
      if (allConceptIds.length > 0) {
        const concepts = await fastify.pg.query(
          `SELECT c.*, t.title as topic_title, cm.mastery_level
           FROM concepts c
           JOIN topics t ON c.topic_id = t.id
           LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
           WHERE c.id = ANY($2)`,
          [userId, allConceptIds]
        );
        return { ...plan, concepts: concepts.rows };
      }
    }

    return plan;
  });

  // Start a study session
  fastify.post('/api/study/start-session', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { courseId, sessionType } = request.body as { courseId: string; sessionType: string };

    const sessionId = uuid();
    await fastify.pg.query(
      `INSERT INTO study_sessions (id, user_id, course_id, session_type)
       VALUES ($1, $2, $3, $4)`,
      [sessionId, userId, courseId, sessionType || 'lesson']
    );

    return { sessionId };
  });

  // Submit an answer
  fastify.post('/api/study/submit-answer', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { sessionId, questionId, answer } = request.body as {
      sessionId: string;
      questionId: string;
      answer: string;
    };

    // Get question
    const question = await fastify.pg.query(
      'SELECT * FROM questions WHERE id = $1',
      [questionId]
    );
    if (question.rows.length === 0) return reply.code(404).send({ error: 'Question not found' });

    const q = question.rows[0];
    const correct = answer.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();

    // Update mastery
    const masteryResult = await updateMastery(fastify.pg, userId, q.concept_id, q.course_id, correct);

    // Award XP
    let xpEarned = 0;
    if (correct) {
      xpEarned = XP_REWARDS.QUIZ_CORRECT;
      await awardXP(fastify.pg, userId, xpEarned, 'Quiz correct answer', 'quiz', questionId);
    }

    // Update session stats
    await fastify.pg.query(
      `UPDATE study_sessions SET
        questions_answered = questions_answered + 1,
        questions_correct = questions_correct + $1,
        xp_earned = xp_earned + $2
      WHERE id = $3`,
      [correct ? 1 : 0, xpEarned, sessionId]
    );

    // Update daily plan
    await updateDailyPlanProgress(fastify.pg, userId, q.concept_id);

    return {
      correct,
      correctAnswer: q.correct_answer,
      explanation: q.explanation,
      xpEarned,
      masteryDelta: masteryResult.delta,
    };
  });

  // Complete a session
  fastify.post('/api/study/complete-session', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { sessionId } = request.body as { sessionId: string };

    // Update session
    const session = await fastify.pg.query(
      `UPDATE study_sessions SET
        ended_at = NOW(),
        duration_seconds = EXTRACT(EPOCH FROM NOW() - started_at)::int
      WHERE id = $1 AND user_id = $2
      RETURNING *`,
      [sessionId, userId]
    );

    if (session.rows.length === 0) return reply.code(404).send({ error: 'Session not found' });

    const s = session.rows[0];

    // Update streak
    const streak = await updateStreak(fastify.pg, userId);

    // Check daily goal
    const dailyGoal = await checkDailyGoal(fastify.pg, userId);
    if (dailyGoal.met) {
      await awardXP(fastify.pg, userId, XP_REWARDS.DAILY_GOAL_MET, 'Daily goal met', 'daily_goal');
    }

    // Check if topic completed
    if (s.questions_answered > 0) {
      const accuracy = s.questions_correct / s.questions_answered;
      // Award lesson complete XP
      await awardXP(fastify.pg, userId, XP_REWARDS.LESSON_COMPLETE, 'Session complete', 'session', sessionId);

      // Check for perfect round
      if (accuracy === 1.0 && s.questions_answered >= 4) {
        await awardXP(fastify.pg, userId, XP_REWARDS.QUIZ_PERFECT_ROUND, 'Perfect quiz round', 'quiz', sessionId);
      }
    }

    return {
      sessionId: s.id,
      duration: s.duration_seconds,
      questionsAnswered: s.questions_answered,
      questionsCorrect: s.questions_correct,
      accuracy: s.questions_answered > 0 ? s.questions_correct / s.questions_answered : 0,
      xpEarned: s.xp_earned,
      streakDays: streak.streakDays,
      dailyGoalMet: dailyGoal.met,
    };
  });

  // Get all concepts for a topic
  fastify.get('/api/study/topic/:topicId/concepts', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { topicId } = request.params as { topicId: string };

    const concepts = await fastify.pg.query(
      `SELECT c.*, c.diagram, t.title as topic_title,
              cm.mastery_level,
              lp.status as progress_status
       FROM concepts c
       JOIN topics t ON c.topic_id = t.id
       LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $2
       LEFT JOIN lesson_progress lp ON lp.concept_id = c.id AND lp.user_id = $2
       WHERE c.topic_id = $1 AND (c.user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = c.course_id AND co.source_type = 'admin' AND co.is_public = TRUE
       ))
       ORDER BY c.order_index`,
      [topicId, userId]
    );

    return { concepts: concepts.rows };
  });

  // Get lesson content for a concept
  fastify.get('/api/study/lesson/:conceptId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const concept = await fastify.pg.query(
      `SELECT c.*, c.diagram, t.title as topic_title, t.course_id
       FROM concepts c JOIN topics t ON c.topic_id = t.id
       WHERE c.id = $1 AND (c.user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = c.course_id AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );
    if (concept.rows.length === 0) return reply.code(404).send({ error: 'Concept not found' });

    // Get mastery
    const mastery = await fastify.pg.query(
      'SELECT * FROM concept_mastery WHERE concept_id = $1 AND user_id = $2',
      [conceptId, userId]
    );

    return {
      ...concept.rows[0],
      mastery: mastery.rows[0] || null,
    };
  });

  // Generate a visual diagram for a concept
  fastify.get('/api/study/diagram/:conceptId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const concept = await fastify.pg.query(
      `SELECT title, explanation FROM concepts WHERE id = $1 AND (user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = course_id AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );
    if (concept.rows.length === 0) return reply.code(404).send({ error: 'Concept not found' });

    const diagram = await generateLessonDiagram(concept.rows[0].title, concept.rows[0].explanation);
    return { diagram };
  });

  // Get quiz for a topic
  fastify.get('/api/study/quiz/:topicId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { topicId } = request.params as { topicId: string };

    const topic = await fastify.pg.query(
      `SELECT * FROM topics WHERE id = $1 AND (user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = course_id AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [topicId, userId]
    );
    if (topic.rows.length === 0) return reply.code(404).send({ error: 'Topic not found' });

    const questions = await fastify.pg.query(
      'SELECT * FROM questions WHERE topic_id = $1 ORDER BY RANDOM() LIMIT 10',
      [topicId]
    );

    return {
      topicId,
      topicTitle: topic.rows[0].title,
      questions: questions.rows,
    };
  });

  // Complete a lesson (concept) — update progress, unlock next topic if needed
  fastify.post('/api/study/complete-lesson', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId, quizScore, quizAnswers } = request.body as {
      conceptId: string;
      quizScore?: number;
      quizAnswers?: any;
    };

    try {
    // Get concept info
    const concept = await fastify.pg.query(
      `SELECT c.*, t.course_id, t.id as topic_id_ref FROM concepts c
       JOIN topics t ON c.topic_id = t.id
       WHERE c.id = $1 AND (c.user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = t.course_id AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );
    if (concept.rows.length === 0) return reply.code(404).send({ error: 'Concept not found' });

    const c = concept.rows[0];
    const courseId = c.course_id;
    const topicId = c.topic_id_ref || c.topic_id;

    // Upsert lesson_progress
    await fastify.pg.query(
      `INSERT INTO lesson_progress (id, user_id, concept_id, course_id, status, quiz_score, quiz_answers, completed_at, started_at)
       VALUES ($1, $2, $3, $4, 'completed', $5, $6, NOW(), NOW())
       ON CONFLICT (user_id, concept_id)
       DO UPDATE SET status = 'completed', quiz_score = $5, quiz_answers = $6, completed_at = NOW()`,
      [uuid(), userId, conceptId, courseId, quizScore ?? null, quizAnswers ? JSON.stringify(quizAnswers) : null]
    );

    // Upsert concept_mastery so the frontend can track completed lessons
    // Mastery level based on quiz performance (or 0.7 if no quiz)
    const masteryValue = quizScore == null ? 0.7
      : quizScore >= 80 ? 0.7
      : quizScore >= 50 ? 0.5
      : 0.3;
    const masteryCorrect = quizScore != null && quizScore >= 50 ? 1 : 0;
    const masteryIncorrect = quizScore != null && quizScore < 50 ? 1 : 0;
    await fastify.pg.query(
      `INSERT INTO concept_mastery (id, user_id, concept_id, course_id, mastery_level, times_studied, times_correct, times_incorrect, struggling, last_studied_at)
       VALUES ($1, $2, $3, $4, $5, 1, $6, $7, false, NOW())
       ON CONFLICT (user_id, concept_id)
       DO UPDATE SET
         mastery_level = GREATEST(concept_mastery.mastery_level, $5),
         times_studied = concept_mastery.times_studied + 1,
         last_studied_at = NOW(),
         updated_at = NOW()`,
      [uuid(), userId, conceptId, courseId, masteryValue, masteryCorrect, masteryIncorrect]
    );

    // Check if this concept was already completed before (avoid double counting)
    // We count all completed concepts for this topic now
    const completedInTopic = await fastify.pg.query(
      `SELECT COUNT(*)::int as cnt FROM lesson_progress lp
       JOIN concepts co ON lp.concept_id = co.id
       WHERE co.topic_id = $1 AND lp.user_id = $2 AND lp.status = 'completed'`,
      [topicId, userId]
    );

    const completedCount = completedInTopic.rows[0].cnt;

    // Update topic completed_concepts count
    await fastify.pg.query(
      `UPDATE topics SET completed_concepts = $1, status = CASE
        WHEN $1 >= total_concepts THEN 'completed'
        WHEN $1 > 0 THEN 'in_progress'
        ELSE status
       END, updated_at = NOW()
       WHERE id = $2`,
      [completedCount, topicId]
    );

    // Update course count and check topic status in parallel
    const [completedInCourse, topicNow] = await Promise.all([
      fastify.pg.query(
        `SELECT COUNT(*)::int as cnt FROM lesson_progress
         WHERE course_id = $1 AND user_id = $2 AND status = 'completed'`,
        [courseId, userId]
      ),
      fastify.pg.query('SELECT * FROM topics WHERE id = $1', [topicId]),
    ]);
    await fastify.pg.query(
      `UPDATE courses SET completed_concepts = $1, updated_at = NOW() WHERE id = $2`,
      [completedInCourse.rows[0].cnt, courseId]
    );
    if (topicNow.rows[0]?.status === 'completed') {
      const nextTopic = await fastify.pg.query(
        `SELECT id FROM topics WHERE course_id = $1 AND order_index > $2 AND status = 'locked'
         ORDER BY order_index LIMIT 1`,
        [courseId, topicNow.rows[0].order_index]
      );
      if (nextTopic.rows.length > 0) {
        await fastify.pg.query(
          `UPDATE topics SET status = 'available', updated_at = NOW() WHERE id = $1`,
          [nextTopic.rows[0].id]
        );
      }

      // Award topic completion XP
      await awardXP(fastify.pg, userId, XP_REWARDS.TOPIC_COMPLETE, 'Topic completed', 'topic', topicId);
    }

    // Award lesson completion XP
    await awardXP(fastify.pg, userId, XP_REWARDS.LESSON_COMPLETE, 'Lesson completed', 'lesson', conceptId);

    // Update streak
    await updateStreak(fastify.pg, userId);

    return { success: true, completedInTopic: completedCount };
    } catch (err) {
      fastify.log.error(err, 'complete-lesson failed');
      return reply.code(500).send({ error: 'Failed to complete lesson' });
    }
  });

  // Get quiz questions for a concept (from quiz_questions JSONB column)
  fastify.get('/api/study/concept-quiz/:conceptId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const concept = await fastify.pg.query(
      `SELECT quiz_questions FROM concepts WHERE id = $1 AND (user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = course_id AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );
    if (concept.rows.length === 0) return reply.code(404).send({ error: 'Concept not found' });

    let questions = concept.rows[0].quiz_questions;
    if (questions && typeof questions === 'string') {
      questions = JSON.parse(questions);
    }

    // If no inline quiz, fallback to questions table
    if (!questions || (Array.isArray(questions) && questions.length === 0)) {
      const dbQuestions = await fastify.pg.query(
        'SELECT * FROM questions WHERE concept_id = $1 ORDER BY RANDOM() LIMIT 5',
        [conceptId]
      );
      return { questions: dbQuestions.rows, source: 'database' };
    }

    return { questions, source: 'inline' };
  });

  // Knowledge Cards — aggregate key_terms across all courses
  fastify.get('/api/study/knowledge-cards', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { courseId, q } = request.query as { courseId?: string; q?: string };

    let sql = `
      SELECT c.id as concept_id, c.title as lesson_title, c.content_blocks,
             t.title as section_title, co.id as course_id, co.title as course_title
      FROM concepts c
      JOIN topics t ON c.topic_id = t.id
      JOIN courses co ON c.course_id = co.id
      WHERE c.user_id = $1 AND c.content_blocks IS NOT NULL
    `;
    const params: any[] = [userId];
    if (courseId) {
      params.push(courseId);
      sql += ` AND c.course_id = $${params.length}`;
    }
    sql += ` ORDER BY co.title, t.order_index, c.order_index`;

    const result = await fastify.pg.query(sql, params);

    const cards: any[] = [];
    for (const row of result.rows) {
      const blocks = typeof row.content_blocks === 'string'
        ? JSON.parse(row.content_blocks)
        : row.content_blocks;
      if (!Array.isArray(blocks)) continue;

      for (const block of blocks) {
        if (block.type !== 'key_term') continue;
        if (q && !block.term?.toLowerCase().includes(q.toLowerCase()) && !block.definition?.toLowerCase().includes(q.toLowerCase())) continue;
        cards.push({
          term: block.term,
          definition: block.definition,
          example: block.example,
          lessonTitle: row.lesson_title,
          sectionTitle: row.section_title,
          courseTitle: row.course_title,
          courseId: row.course_id,
          conceptId: row.concept_id,
        });
      }
    }

    return { cards, total: cards.length };
  });
}
