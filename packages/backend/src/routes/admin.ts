import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';
import { requireAdmin } from '../plugins/admin.js';
import { runCourseAgent } from '../services/course-agent.js';
import { clerkClient } from '@clerk/fastify';

export default async function adminRoutes(fastify: FastifyInstance) {
  const adminHook = { preHandler: [requireAdmin] };

  // ── Check ───────────────────────────────────────────────────────────────
  fastify.get('/api/admin/check', adminHook, async () => {
    return { isAdmin: true };
  });

  // ── Dashboard Stats ─────────────────────────────────────────────────────
  fastify.get('/api/admin/stats', adminHook, async () => {
    const result = await fastify.pg.query(`
      SELECT
        (SELECT COUNT(DISTINCT user_id)::int FROM user_profiles) as total_users,
        (SELECT COUNT(*)::int FROM courses) as total_courses,
        (SELECT COUNT(DISTINCT user_id)::int FROM study_sessions WHERE started_at > NOW() - INTERVAL '7 days') as active_learners,
        (SELECT COALESCE(SUM(duration_seconds), 0)::bigint FROM study_sessions) as total_study_seconds
    `);
    const row = result.rows[0];
    return {
      totalUsers: row.total_users,
      totalCourses: row.total_courses,
      activeLearners: row.active_learners,
      totalStudyHours: Math.round(Number(row.total_study_seconds) / 3600),
    };
  });

  // ── Recent Activity ─────────────────────────────────────────────────────
  fastify.get('/api/admin/activity', adminHook, async (request: FastifyRequest) => {
    const { limit } = request.query as { limit?: string };
    const result = await fastify.pg.query(
      `SELECT ss.user_id, ss.session_type, ss.started_at, ss.duration_seconds, ss.xp_earned,
              c.title as course_title, up.display_name
       FROM study_sessions ss
       LEFT JOIN courses c ON c.id = ss.course_id
       LEFT JOIN user_profiles up ON up.user_id = ss.user_id
       ORDER BY ss.started_at DESC
       LIMIT $1`,
      [parseInt(limit || '10', 10)]
    );
    return result.rows;
  });

  // ── User Management ─────────────────────────────────────────────────────

  // List users (Clerk + local data)
  fastify.get('/api/admin/users', adminHook, async (request: FastifyRequest) => {
    const { search, page, limit } = request.query as { search?: string; page?: string; limit?: string };
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '20', 10);
    const offset = (pageNum - 1) * limitNum;

    // Get users from Clerk
    const clerkResult = await clerkClient.users.getUserList({
      limit: limitNum,
      offset,
      query: search || undefined,
    });

    const clerkUsers = clerkResult.data;
    const total = clerkResult.totalCount;

    if (clerkUsers.length === 0) return { users: [], total };

    const userIds = clerkUsers.map(u => u.id);

    // Batch query local data
    const profiles = await fastify.pg.query(
      `SELECT user_id, xp, level, streak_days, last_study_date
       FROM user_profiles WHERE user_id = ANY($1)`,
      [userIds]
    );

    const enrollments = await fastify.pg.query(
      `SELECT user_id, COUNT(*)::int as course_count
       FROM course_enrollments WHERE user_id = ANY($1)
       GROUP BY user_id`,
      [userIds]
    );

    const studyTime = await fastify.pg.query(
      `SELECT user_id, COALESCE(SUM(duration_seconds), 0)::int as total_seconds
       FROM study_sessions WHERE user_id = ANY($1)
       GROUP BY user_id`,
      [userIds]
    );

    // Build lookup maps
    const profileMap = new Map(profiles.rows.map(r => [r.user_id, r]));
    const enrollMap = new Map(enrollments.rows.map(r => [r.user_id, r.course_count]));
    const studyMap = new Map(studyTime.rows.map(r => [r.user_id, r.total_seconds]));

    const users = clerkUsers.map(u => {
      const profile = profileMap.get(u.id);
      return {
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.emailAddresses[0]?.emailAddress || '',
        imageUrl: u.imageUrl,
        createdAt: u.createdAt,
        xp: profile?.xp || 0,
        level: profile?.level || 1,
        streak: profile?.streak_days || 0,
        lastStudyDate: profile?.last_study_date || null,
        courseCount: enrollMap.get(u.id) || 0,
        totalStudySeconds: studyMap.get(u.id) || 0,
      };
    });

    return { users, total };
  });

  // User detail
  fastify.get('/api/admin/users/:userId', adminHook, async (request: FastifyRequest, reply: FastifyReply) => {
    const { userId } = request.params as { userId: string };

    let clerkUser;
    try {
      clerkUser = await clerkClient.users.getUser(userId);
    } catch {
      return reply.code(404).send({ error: 'User not found in Clerk' });
    }

    const profile = await fastify.pg.query(
      'SELECT * FROM user_profiles WHERE user_id = $1', [userId]
    );

    const courses = await fastify.pg.query(
      `SELECT c.id, c.title, c.total_concepts, c.status, ce.role, ce.enrolled_at,
              (SELECT COUNT(*)::int FROM lesson_progress lp
               WHERE lp.user_id = $1 AND lp.course_id = c.id AND lp.status = 'completed') as completed_lessons
       FROM course_enrollments ce
       JOIN courses c ON c.id = ce.course_id
       WHERE ce.user_id = $1
       ORDER BY ce.enrolled_at DESC`,
      [userId]
    );

    const sessions = await fastify.pg.query(
      `SELECT ss.*, c.title as course_title
       FROM study_sessions ss
       LEFT JOIN courses c ON c.id = ss.course_id
       WHERE ss.user_id = $1
       ORDER BY ss.started_at DESC LIMIT 20`,
      [userId]
    );

    const xpHistory = await fastify.pg.query(
      `SELECT DATE(created_at) as date, SUM(amount)::int as xp
       FROM xp_ledger WHERE user_id = $1 AND created_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(created_at) ORDER BY date`,
      [userId]
    );

    return {
      user: {
        id: clerkUser.id,
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        imageUrl: clerkUser.imageUrl,
        createdAt: clerkUser.createdAt,
      },
      profile: profile.rows[0] || null,
      courses: courses.rows,
      recentSessions: sessions.rows,
      xpHistory: xpHistory.rows,
    };
  });

  // Reset user progress
  fastify.post('/api/admin/users/:userId/reset-progress', adminHook, async (request: FastifyRequest) => {
    const { userId } = request.params as { userId: string };
    const { courseId } = (request.body as { courseId?: string }) || {};

    const client = await fastify.pg.connect();
    try {
      await client.query('BEGIN');
      if (courseId) {
        await client.query('DELETE FROM lesson_progress WHERE user_id = $1 AND course_id = $2', [userId, courseId]);
        await client.query('DELETE FROM concept_mastery WHERE user_id = $1 AND course_id = $2', [userId, courseId]);
        await client.query('DELETE FROM retrieval_sessions WHERE user_id = $1 AND course_id = $2', [userId, courseId]);
        await client.query('DELETE FROM study_sessions WHERE user_id = $1 AND course_id = $2', [userId, courseId]);
      } else {
        await client.query('DELETE FROM lesson_progress WHERE user_id = $1', [userId]);
        await client.query('DELETE FROM concept_mastery WHERE user_id = $1', [userId]);
        await client.query('DELETE FROM retrieval_sessions WHERE user_id = $1', [userId]);
        await client.query('DELETE FROM study_sessions WHERE user_id = $1', [userId]);
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return { success: true };
  });

  // ── Course Management ───────────────────────────────────────────────────

  // List ALL courses (admin view)
  fastify.get('/api/admin/courses', adminHook, async () => {
    const result = await fastify.pg.query(
      `SELECT c.*,
              (SELECT COUNT(*)::int FROM topics WHERE course_id = c.id) as topic_count,
              (SELECT COUNT(*)::int FROM concepts WHERE course_id = c.id) as lesson_count,
              (SELECT COUNT(DISTINCT user_id)::int FROM course_enrollments WHERE course_id = c.id) as enrollment_count
       FROM courses c ORDER BY c.updated_at DESC`
    );
    return result.rows;
  });

  // Course detail with analytics
  fastify.get('/api/admin/courses/:courseId', adminHook, async (request: FastifyRequest, reply: FastifyReply) => {
    const { courseId } = request.params as { courseId: string };

    const course = await fastify.pg.query(
      `SELECT c.*,
              (SELECT COUNT(DISTINCT user_id)::int FROM course_enrollments WHERE course_id = c.id) as enrollment_count,
              (SELECT COUNT(DISTINCT ce.user_id)::int
               FROM course_enrollments ce
               WHERE ce.course_id = c.id
                 AND c.total_concepts > 0
                 AND (SELECT COUNT(*) FROM lesson_progress lp
                      WHERE lp.user_id = ce.user_id AND lp.course_id = c.id AND lp.status = 'completed')
                     = c.total_concepts) as completion_count,
              (SELECT ROUND(AVG(lp.quiz_score)::numeric, 1)
               FROM lesson_progress lp
               WHERE lp.course_id = c.id AND lp.quiz_score IS NOT NULL) as avg_quiz_score
       FROM courses c WHERE c.id = $1`,
      [courseId]
    );
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    const topics = await fastify.pg.query(
      `SELECT t.*, (SELECT COUNT(*)::int FROM concepts WHERE topic_id = t.id) as lesson_count
       FROM topics t WHERE t.course_id = $1 ORDER BY t.order_index`,
      [courseId]
    );

    const concepts = await fastify.pg.query(
      `SELECT id, title, topic_id, order_index, estimated_minutes, difficulty
       FROM concepts WHERE course_id = $1 ORDER BY order_index`,
      [courseId]
    );

    return {
      course: course.rows[0],
      topics: topics.rows,
      concepts: concepts.rows,
    };
  });

  // Update course metadata
  fastify.put('/api/admin/courses/:courseId', adminHook, async (request: FastifyRequest, reply: FastifyReply) => {
    const { courseId } = request.params as { courseId: string };
    const { title, description, experience_level, learning_goal, cover_color } = request.body as {
      title?: string; description?: string; experience_level?: string; learning_goal?: string; cover_color?: string;
    };

    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (title !== undefined) { fields.push(`title = $${idx++}`); values.push(title); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
    if (experience_level !== undefined) { fields.push(`experience_level = $${idx++}`); values.push(experience_level); }
    if (learning_goal !== undefined) { fields.push(`learning_goal = $${idx++}`); values.push(learning_goal); }
    if (cover_color !== undefined) { fields.push(`cover_color = $${idx++}`); values.push(cover_color); }

    if (fields.length === 0) return reply.code(400).send({ error: 'No fields to update' });

    fields.push(`updated_at = NOW()`);
    values.push(courseId);

    await fastify.pg.query(
      `UPDATE courses SET ${fields.join(', ')} WHERE id = $${idx}`,
      values
    );

    return { success: true };
  });

  // Update lesson
  fastify.put('/api/admin/courses/:courseId/lessons/:lessonId', adminHook, async (request: FastifyRequest, reply: FastifyReply) => {
    const { lessonId } = request.params as { courseId: string; lessonId: string };
    const body = request.body as {
      title?: string; explanation?: string; key_points?: string[];
      content_blocks?: any[]; quiz_questions?: any[]; estimated_minutes?: number;
    };

    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (body.title !== undefined) { fields.push(`title = $${idx++}`); values.push(body.title); }
    if (body.explanation !== undefined) { fields.push(`explanation = $${idx++}`); values.push(body.explanation); }
    if (body.key_points !== undefined) { fields.push(`key_points = $${idx++}`); values.push(JSON.stringify(body.key_points)); }
    if (body.content_blocks !== undefined) { fields.push(`content_blocks = $${idx++}`); values.push(JSON.stringify(body.content_blocks)); }
    if (body.quiz_questions !== undefined) { fields.push(`quiz_questions = $${idx++}`); values.push(JSON.stringify(body.quiz_questions)); }
    if (body.estimated_minutes !== undefined) { fields.push(`estimated_minutes = $${idx++}`); values.push(body.estimated_minutes); }

    if (fields.length === 0) return reply.code(400).send({ error: 'No fields to update' });

    fields.push(`updated_at = NOW()`);
    values.push(lessonId);

    await fastify.pg.query(
      `UPDATE concepts SET ${fields.join(', ')} WHERE id = $${idx}`,
      values
    );

    return { success: true };
  });

  // Reorder sections
  fastify.post('/api/admin/courses/:courseId/sections/reorder', adminHook, async (request: FastifyRequest) => {
    const { courseId } = request.params as { courseId: string };
    const { sectionIds } = request.body as { sectionIds: string[] };

    const client = await fastify.pg.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < sectionIds.length; i++) {
        await client.query(
          'UPDATE topics SET order_index = $1 WHERE id = $2 AND course_id = $3',
          [i, sectionIds[i], courseId]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return { success: true };
  });

  // Generate course with AI
  fastify.post('/api/admin/courses/generate', adminHook, async (request: FastifyRequest) => {
    const userId = request.userId!;
    const { topic, level, goals } = request.body as { topic: string; level: string; goals: string };

    const courseId = uuid();

    // Create course record
    await fastify.pg.query(
      `INSERT INTO courses (id, user_id, title, description, source_type, status, is_public, experience_level, learning_goal)
       VALUES ($1, $2, $3, $4, 'admin', 'generating', TRUE, $5, $6)`,
      [courseId, userId, topic, `AI-generated course on ${topic}`, level || 'beginner', goals || '']
    );

    // Auto-enroll admin as creator
    await fastify.pg.query(
      `INSERT INTO course_enrollments (id, course_id, user_id, role) VALUES ($1, $2, $3, 'creator')`,
      [uuid(), courseId, userId]
    );

    // Run agent in background
    (async () => {
      try {
        await runCourseAgent({
          pool: fastify.pg,
          fastify,
          userId,
          courseId,
          topic,
          level: level || 'beginner',
          goals: goals || 'comprehensive understanding',
        });
      } catch (err) {
        fastify.log.error(err, 'Admin course generation failed');
        await fastify.pg.query(
          `UPDATE courses SET status = 'archived', updated_at = NOW() WHERE id = $1`,
          [courseId]
        );
      }
    })();

    return { courseId, status: 'generating' };
  });

  // Poll course generation status
  fastify.get('/api/admin/courses/:courseId/status', adminHook, async (request: FastifyRequest) => {
    const { courseId } = request.params as { courseId: string };
    const result = await fastify.pg.query(
      `SELECT c.status, c.total_concepts,
              (SELECT COUNT(*)::int FROM topics WHERE course_id = c.id) as section_count,
              (SELECT COUNT(*)::int FROM concepts WHERE course_id = c.id) as lesson_count
       FROM courses c WHERE c.id = $1`,
      [courseId]
    );
    return result.rows[0] || { status: 'not_found' };
  });

  // Import a full course from JSON
  fastify.post('/api/admin/courses/import', adminHook, async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const body = request.body as {
      title: string;
      description?: string;
      experience_level?: string;
      learning_goal?: string;
      cover_color?: string;
      daily_minutes?: number;
      sections: Array<{
        title: string;
        description?: string;
        lessons: Array<{
          title: string;
          explanation?: string;
          key_points?: string[];
          difficulty?: number;
          estimated_minutes?: number;
          content_blocks?: any[];
          quiz_questions?: any[];
        }>;
      }>;
    };

    // Validate
    if (!body.title) return reply.code(400).send({ error: 'Course title is required' });
    if (!body.sections || !Array.isArray(body.sections) || body.sections.length === 0) {
      return reply.code(400).send({ error: 'At least one section is required' });
    }
    for (let i = 0; i < body.sections.length; i++) {
      const s = body.sections[i];
      if (!s.title) return reply.code(400).send({ error: `Section ${i + 1} missing title` });
      if (!s.lessons || !Array.isArray(s.lessons) || s.lessons.length === 0) {
        return reply.code(400).send({ error: `Section "${s.title}" must have at least one lesson` });
      }
      for (let j = 0; j < s.lessons.length; j++) {
        if (!s.lessons[j].title) {
          return reply.code(400).send({ error: `Section "${s.title}", lesson ${j + 1} missing title` });
        }
      }
    }

    const client = await fastify.pg.connect();
    try {
      await client.query('BEGIN');

      const courseId = uuid();
      let totalLessons = 0;
      body.sections.forEach(s => { totalLessons += s.lessons.length; });

      await client.query(
        `INSERT INTO courses (id, user_id, title, description, source_type, status, is_public,
                              experience_level, learning_goal, cover_color, daily_minutes, total_concepts)
         VALUES ($1, $2, $3, $4, 'admin', 'active', TRUE, $5, $6, $7, $8, $9)`,
        [
          courseId, userId, body.title, body.description || null,
          body.experience_level || 'beginner', body.learning_goal || null,
          body.cover_color || 'blue', body.daily_minutes || 15, totalLessons,
        ]
      );

      for (let si = 0; si < body.sections.length; si++) {
        const section = body.sections[si];
        const topicId = uuid();

        await client.query(
          `INSERT INTO topics (id, course_id, user_id, title, description, order_index, status, total_concepts)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            topicId, courseId, userId, section.title, section.description || null,
            si, si === 0 ? 'available' : 'locked', section.lessons.length,
          ]
        );

        for (let li = 0; li < section.lessons.length; li++) {
          const lesson = section.lessons[li];
          const conceptId = uuid();

          await client.query(
            `INSERT INTO concepts (id, topic_id, course_id, user_id, title, explanation,
                                   key_points, order_index, difficulty, estimated_minutes,
                                   content_blocks, quiz_questions)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
            [
              conceptId, topicId, courseId, userId,
              lesson.title, lesson.explanation || '',
              JSON.stringify(lesson.key_points || []),
              li, lesson.difficulty || 1, lesson.estimated_minutes || 5,
              JSON.stringify(lesson.content_blocks || []),
              JSON.stringify(lesson.quiz_questions || []),
            ]
          );
        }
      }

      await client.query(
        `INSERT INTO course_enrollments (id, course_id, user_id, role) VALUES ($1, $2, $3, 'creator')`,
        [uuid(), courseId, userId]
      );

      await client.query('COMMIT');

      return reply.code(201).send({
        id: courseId,
        title: body.title,
        sectionCount: body.sections.length,
        lessonCount: totalLessons,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });

  // Publish a course
  fastify.post('/api/admin/courses/:id/publish', adminHook, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const course = await fastify.pg.query('SELECT * FROM courses WHERE id = $1', [id]);
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    const count = await fastify.pg.query(
      'SELECT COUNT(*)::int as cnt FROM concepts WHERE course_id = $1', [id]
    );

    await fastify.pg.query(
      `UPDATE topics SET status = CASE WHEN order_index = 0 THEN 'available' ELSE 'locked' END
       WHERE course_id = $1`, [id]
    );

    await fastify.pg.query(
      `UPDATE courses SET status = 'active', is_public = TRUE, total_concepts = $1, updated_at = NOW()
       WHERE id = $2`,
      [count.rows[0].cnt, id]
    );

    return { success: true };
  });

  // Delete any course
  fastify.delete('/api/admin/courses/:id', adminHook, async (request: FastifyRequest) => {
    const { id } = request.params as { id: string };
    await fastify.pg.query('DELETE FROM lesson_progress WHERE course_id = $1', [id]);
    await fastify.pg.query('DELETE FROM concepts WHERE course_id = $1', [id]);
    await fastify.pg.query('DELETE FROM topics WHERE course_id = $1', [id]);
    await fastify.pg.query('DELETE FROM course_enrollments WHERE course_id = $1', [id]);
    await fastify.pg.query('DELETE FROM courses WHERE id = $1', [id]);
    return { success: true };
  });

  // ── Analytics ───────────────────────────────────────────────────────────

  fastify.get('/api/admin/analytics/overview', adminHook, async () => {
    const daily = await fastify.pg.query(
      `SELECT DATE(started_at) as date,
              COUNT(*)::int as session_count,
              COUNT(DISTINCT user_id)::int as unique_users,
              COALESCE(SUM(duration_seconds), 0)::int as total_seconds
       FROM study_sessions
       WHERE started_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(started_at) ORDER BY date`
    );

    const popular = await fastify.pg.query(
      `SELECT c.id, c.title,
              COUNT(DISTINCT ce.user_id)::int as enrollments
       FROM courses c
       JOIN course_enrollments ce ON ce.course_id = c.id
       GROUP BY c.id, c.title
       ORDER BY enrollments DESC LIMIT 10`
    );

    const funnel = await fastify.pg.query(
      `SELECT c.id, c.title, c.total_concepts,
              COUNT(DISTINCT ce.user_id)::int as enrolled,
              COUNT(DISTINCT CASE WHEN lp_count.cnt > 0 THEN ce.user_id END)::int as started,
              COUNT(DISTINCT CASE WHEN lp_count.cnt = c.total_concepts AND c.total_concepts > 0 THEN ce.user_id END)::int as completed
       FROM courses c
       JOIN course_enrollments ce ON ce.course_id = c.id
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int as cnt
         FROM lesson_progress lp
         WHERE lp.user_id = ce.user_id AND lp.course_id = c.id AND lp.status = 'completed'
       ) lp_count ON TRUE
       GROUP BY c.id, c.title, c.total_concepts
       ORDER BY enrolled DESC
       LIMIT 20`
    );

    return {
      dailyActivity: daily.rows,
      popularCourses: popular.rows,
      completionFunnel: funnel.rows,
    };
  });

  fastify.get('/api/admin/analytics/struggling', adminHook, async () => {
    const result = await fastify.pg.query(
      `SELECT con.id, con.title, con.course_id, c.title as course_title,
              COUNT(CASE WHEN cm.struggling THEN 1 END)::int as struggling_count,
              ROUND(AVG(cm.mastery_level)::numeric, 2) as avg_mastery
       FROM concepts con
       JOIN courses c ON c.id = con.course_id
       JOIN concept_mastery cm ON cm.concept_id = con.id
       GROUP BY con.id, con.title, con.course_id, c.title
       HAVING COUNT(CASE WHEN cm.struggling THEN 1 END) > 0
       ORDER BY struggling_count DESC
       LIMIT 20`
    );
    return result.rows;
  });
}
