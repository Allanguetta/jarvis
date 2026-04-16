import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';
import { runCourseAgent } from '../services/course-agent.js';
import { extractCourseKnowledge } from '../services/lesson-visuals.js';

export default async function courseRoutes(fastify: FastifyInstance) {
  // Create course — spawns the Agent SDK to generate content
  fastify.post('/api/courses', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { title, topic, documentIds, youtubeUrls, deadline, dailyMinutes } = request.body as {
      title?: string;
      topic?: string;
      documentIds?: string[];
      youtubeUrls?: string[];
      deadline?: string;
      dailyMinutes?: number;
    };

    const courseId = uuid();
    const sourceType = topic ? 'topic' : documentIds?.length ? 'document' : 'topic';
    const sourceRefs = [...(documentIds || []), ...(youtubeUrls || [])];

    await fastify.pg.query(
      `INSERT INTO courses (id, user_id, title, source_type, source_refs, deadline, daily_minutes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'generating')`,
      [courseId, userId, title || topic || 'New Course', sourceType, JSON.stringify(sourceRefs),
       deadline || null, dailyMinutes || 15]
    );

    // Parse level and goals from topic string (wizard appends them)
    let parsedTopic = topic || 'General Knowledge';
    let level = 'beginner';
    let goals = 'understand the concepts';

    const levelMatch = parsedTopic.match(/\(Level: (\w+),/);
    const goalsMatch = parsedTopic.match(/Goals: ([^)]+)\)/);
    if (levelMatch) level = levelMatch[1];
    if (goalsMatch) goals = goalsMatch[1];
    parsedTopic = parsedTopic.replace(/\s*\(Level:.*\)$/, '').trim();

    // Run the course agent in background
    (async () => {
      try {
        await runCourseAgent(
          {
            pool: fastify.pg,
            fastify,
            userId,
            courseId,
            topic: parsedTopic,
            level,
            goals,
            documentIds: documentIds?.length ? documentIds : undefined,
          },
          (step, detail) => {
            fastify.log.info({ step, detail, courseId }, 'Course agent progress');
          },
        );

        // Extract KG entities (non-blocking)
        extractCourseKnowledge(fastify.pg, fastify, userId, courseId).catch(() => {});
      } catch (err) {
        fastify.log.error(err, 'Course agent failed');
        // Check if any content was created
        const topicCheck = await fastify.pg.query(
          'SELECT COUNT(*)::int as count FROM topics WHERE course_id = $1',
          [courseId]
        );
        if (topicCheck.rows[0].count === 0) {
          await fastify.pg.query(
            "UPDATE courses SET status = 'archived', metadata = jsonb_set(COALESCE(metadata, '{}'), '{error}', $1::jsonb) WHERE id = $2",
            [JSON.stringify(String(err)), courseId]
          );
        } else {
          // Some content exists — mark active
          const lessonCount = await fastify.pg.query(
            'SELECT COUNT(*)::int as count FROM concepts WHERE course_id = $1',
            [courseId]
          );
          await fastify.pg.query(
            "UPDATE courses SET total_concepts = $1, status = 'active', updated_at = NOW() WHERE id = $2",
            [lessonCount.rows[0].count, courseId]
          );
        }
      }
    })().catch(() => {});

    return reply.code(201).send({ id: courseId, status: 'generating' });
  });

  // SSE endpoint to stream course generation progress
  fastify.get('/api/courses/:id/progress-stream', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    // Poll course status until done
    const interval = setInterval(async () => {
      try {
        const course = await fastify.pg.query(
          'SELECT status, total_concepts, title FROM courses WHERE id = $1 AND user_id = $2',
          [id, userId]
        );
        if (course.rows.length === 0) {
          clearInterval(interval);
          reply.raw.end();
          return;
        }
        const c = course.rows[0];
        reply.raw.write(`data: ${JSON.stringify({ status: c.status, lessons: c.total_concepts, title: c.title })}\n\n`);

        if (c.status !== 'generating') {
          clearInterval(interval);
          if (!reply.raw.destroyed) reply.raw.end();
        }
      } catch {
        clearInterval(interval);
        if (!reply.raw.destroyed) reply.raw.end();
      }
    }, 2000);

    // Clean up on client disconnect
    request.raw.on('close', () => {
      clearInterval(interval);
    });
    request.raw.on('error', () => {
      clearInterval(interval);
    });
  });

  // List courses (own + public + enrolled)
  fastify.get('/api/courses', async (request: FastifyRequest) => {
    const userId = request.userId!;
    const result = await fastify.pg.query(
      `SELECT * FROM courses WHERE user_id = $1
       UNION
       SELECT c.* FROM courses c WHERE c.is_public = TRUE AND c.status = 'active' AND c.user_id != $1
       UNION
       SELECT c.* FROM courses c JOIN course_enrollments ce ON ce.course_id = c.id WHERE ce.user_id = $1 AND c.user_id != $1
       ORDER BY updated_at DESC`,
      [userId]
    );
    return result.rows;
  });

  // Get course with topics
  fastify.get('/api/courses/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const course = await fastify.pg.query(
      `SELECT * FROM courses WHERE id = $1 AND (user_id = $2 OR is_public = TRUE OR EXISTS (SELECT 1 FROM course_enrollments WHERE course_id = $1 AND user_id = $2))`,
      [id, userId]
    );
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    // Auto-enroll user in public courses they haven't enrolled in yet
    if (course.rows[0].is_public && course.rows[0].user_id !== userId) {
      await fastify.pg.query(
        `INSERT INTO course_enrollments (id, course_id, user_id, role) VALUES ($1, $2, $3, 'member')
         ON CONFLICT (user_id, course_id) DO NOTHING`,
        [uuid(), id, userId]
      );
    }

    const topics = await fastify.pg.query(
      'SELECT * FROM topics WHERE course_id = $1 ORDER BY order_index',
      [id]
    );

    return { ...course.rows[0], topics: topics.rows };
  });

  // Delete course
  fastify.delete('/api/courses/:id', async (request: FastifyRequest) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    await fastify.pg.query('DELETE FROM courses WHERE id = $1 AND user_id = $2', [id, userId]);
    return { success: true };
  });

  // Ingest additional material
  fastify.post('/api/courses/:id/ingest', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const { documentIds } = request.body as { documentIds?: string[] };

    if (!documentIds?.length) return reply.code(400).send({ error: 'No documents provided' });

    // Run agent with document IDs
    (async () => {
      try {
        await runCourseAgent({
          pool: fastify.pg,
          fastify,
          userId,
          courseId: id,
          topic: 'Additional material for existing course',
          level: 'intermediate',
          goals: 'incorporate new material',
          documentIds,
        });
      } catch (err) {
        fastify.log.error(err, 'Material ingestion agent failed');
      }
    })().catch(() => {});

    return { status: 'ingesting' };
  });

  // ==================== Course Sharing ====================

  fastify.post('/api/courses/:id/share', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const course = await fastify.pg.query('SELECT * FROM courses WHERE id = $1 AND user_id = $2', [id, userId]);
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    let shareCode = course.rows[0].share_code;
    if (!shareCode) {
      shareCode = uuid().replace(/-/g, '').slice(0, 8).toUpperCase();
      await fastify.pg.query('UPDATE courses SET share_code = $1, is_public = TRUE, updated_at = NOW() WHERE id = $2', [shareCode, id]);
      await fastify.pg.query(
        `INSERT INTO course_enrollments (id, course_id, user_id, role) VALUES ($1, $2, $3, 'creator') ON CONFLICT (user_id, course_id) DO NOTHING`,
        [uuid(), id, userId]
      );
      syncCourseToMeili(id);
    }
    return { shareCode };
  });

  fastify.get('/api/courses/join/:code', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { code } = request.params as { code: string };
    const course = await fastify.pg.query('SELECT * FROM courses WHERE share_code = $1', [code.toUpperCase()]);
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    const enrollment = await fastify.pg.query(
      `INSERT INTO course_enrollments (id, course_id, user_id, role) VALUES ($1, $2, $3, 'member') ON CONFLICT (user_id, course_id) DO NOTHING RETURNING id`,
      [uuid(), course.rows[0].id, userId]
    );
    if (enrollment.rows.length > 0) {
      await fastify.pg.query('UPDATE courses SET enrollment_count = enrollment_count + 1 WHERE id = $1', [course.rows[0].id]);
    }
    return course.rows[0];
  });

  fastify.get('/api/courses/:id/members', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const access = await fastify.pg.query(
      `SELECT 1 FROM courses WHERE id = $1 AND user_id = $2 UNION SELECT 1 FROM course_enrollments WHERE course_id = $1 AND user_id = $2`,
      [id, userId]
    );
    if (access.rows.length === 0) return reply.code(403).send({ error: 'No access' });

    const members = await fastify.pg.query(
      `SELECT ce.user_id, ce.role, ce.lessons_completed, ce.enrolled_at,
              up.display_name, up.xp, up.level, up.streak_days
       FROM course_enrollments ce LEFT JOIN user_profiles up ON ce.user_id = up.user_id
       WHERE ce.course_id = $1 ORDER BY ce.enrolled_at`,
      [id]
    );
    return { members: members.rows };
  });

  // ==================== Course Discovery ====================

  // Meilisearch sync helper
  async function syncCourseToMeili(courseId: string) {
    if (!fastify.meili) return;
    try {
      const { rows } = await fastify.pg.query(
        'SELECT id, title, description, learning_goal, experience_level, source_type, is_public, status, cover_color, enrollment_count, created_at FROM courses WHERE id = $1',
        [courseId]
      );
      if (rows[0]) await fastify.meili.index('courses').addDocuments([rows[0]]);
    } catch { /* non-fatal */ }
  }

  // Explore public courses
  fastify.get('/api/courses/explore', async (request: FastifyRequest) => {
    const userId = request.userId!;
    const { q, level, sort, page, limit } = request.query as {
      q?: string; level?: string; sort?: string; page?: string; limit?: string;
    };
    const pageNum = parseInt(page || '1', 10);
    const limitNum = Math.min(parseInt(limit || '20', 10), 50);
    const offset = (pageNum - 1) * limitNum;
    const sortBy = sort === 'newest' ? 'created_at' : 'enrollment_count';

    // Try Meilisearch first
    if (q && fastify.meili) {
      try {
        const filters = ["is_public = true", "status = 'active'"];
        if (level && level !== 'all') filters.push(`experience_level = '${level}'`);

        const results = await fastify.meili.index('courses').search(q, {
          filter: filters.join(' AND '),
          sort: [`${sortBy}:desc`],
          limit: limitNum,
          offset,
        });

        const courseIds = results.hits.map((h: any) => h.id);
        // Get enrollment status for these courses
        const enrolled = courseIds.length > 0
          ? await fastify.pg.query(
              'SELECT course_id FROM course_enrollments WHERE user_id = $1 AND course_id = ANY($2)',
              [userId, courseIds]
            )
          : { rows: [] };
        const enrolledSet = new Set(enrolled.rows.map((r: any) => r.course_id));

        // Get creator names
        const creators = courseIds.length > 0
          ? await fastify.pg.query(
              'SELECT c.id, up.display_name FROM courses c LEFT JOIN user_profiles up ON c.user_id = up.user_id WHERE c.id = ANY($1)',
              [courseIds]
            )
          : { rows: [] };
        const creatorMap = new Map(creators.rows.map((r: any) => [r.id, r.display_name]));

        const courses = results.hits.map((h: any) => ({
          ...h,
          is_enrolled: enrolledSet.has(h.id) || h.user_id === userId,
          creator_name: creatorMap.get(h.id) || null,
        }));

        return { courses, total: results.estimatedTotalHits || results.hits.length };
      } catch {
        // Fall through to Postgres
      }
    }

    // Postgres fallback
    // Build filter conditions — separate param tracking for count vs main query
    const filterConditions = ['c.is_public = TRUE', "c.status = 'active'"];
    const filterValues: any[] = [];
    let filterIdx = 1;

    if (q) {
      filterConditions.push(`(c.title ILIKE $${filterIdx} OR c.description ILIKE $${filterIdx})`);
      filterValues.push(`%${q}%`);
      filterIdx++;
    }
    if (level && level !== 'all') {
      filterConditions.push(`c.experience_level = $${filterIdx}`);
      filterValues.push(level);
      filterIdx++;
    }

    const orderBy = sortBy === 'created_at' ? 'c.created_at DESC' : 'c.enrollment_count DESC';
    const whereClause = filterConditions.join(' AND ');

    const countResult = await fastify.pg.query(
      `SELECT COUNT(*)::int as total FROM courses c WHERE ${whereClause}`,
      filterValues
    );

    // Main query has userId as $1, then filter params shifted by 1
    const mainValues: any[] = [userId];
    const mainConditions = ['c.is_public = TRUE', "c.status = 'active'"];
    let mainIdx = 2;

    if (q) {
      mainConditions.push(`(c.title ILIKE $${mainIdx} OR c.description ILIKE $${mainIdx})`);
      mainValues.push(`%${q}%`);
      mainIdx++;
    }
    if (level && level !== 'all') {
      mainConditions.push(`c.experience_level = $${mainIdx}`);
      mainValues.push(level);
      mainIdx++;
    }

    mainValues.push(limitNum, offset);
    const result = await fastify.pg.query(
      `SELECT c.*, up.display_name as creator_name,
              EXISTS(SELECT 1 FROM course_enrollments ce WHERE ce.course_id = c.id AND ce.user_id = $1) as is_enrolled
       FROM courses c
       LEFT JOIN user_profiles up ON c.user_id = up.user_id
       WHERE ${mainConditions.join(' AND ')}
       ORDER BY ${orderBy}
       LIMIT $${mainIdx} OFFSET $${mainIdx + 1}`,
      mainValues
    );

    return { courses: result.rows, total: countResult.rows[0]?.total || 0 };
  });

  // Search public courses (lightweight, for wizard recommendations)
  fastify.get('/api/courses/search-public', async (request: FastifyRequest) => {
    const { q, limit } = request.query as { q?: string; limit?: string };
    const limitNum = Math.min(parseInt(limit || '5', 10), 10);

    if (!q || q.trim().length < 2) return [];

    // Try Meilisearch
    if (fastify.meili) {
      try {
        const results = await fastify.meili.index('courses').search(q, {
          filter: "is_public = true AND status = 'active'",
          limit: limitNum,
        });
        return results.hits.map((h: any) => ({
          id: h.id, title: h.title, description: h.description,
          experience_level: h.experience_level, enrollment_count: h.enrollment_count,
          cover_color: h.cover_color, total_concepts: h.total_concepts,
        }));
      } catch { /* fall through */ }
    }

    // Postgres fallback
    const result = await fastify.pg.query(
      `SELECT id, title, description, experience_level, enrollment_count, total_concepts, cover_color
       FROM courses
       WHERE is_public = TRUE AND status = 'active'
         AND (title ILIKE $1 OR description ILIKE $1)
       ORDER BY enrollment_count DESC
       LIMIT $2`,
      [`%${q}%`, limitNum]
    );
    return result.rows;
  });

  // Enroll in a public course
  fastify.post('/api/courses/:id/enroll', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const course = await fastify.pg.query(
      "SELECT * FROM courses WHERE id = $1 AND is_public = TRUE AND status = 'active'",
      [id]
    );
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found or not public' });

    const enrollment = await fastify.pg.query(
      `INSERT INTO course_enrollments (id, course_id, user_id, role) VALUES ($1, $2, $3, 'member')
       ON CONFLICT (user_id, course_id) DO NOTHING RETURNING id`,
      [uuid(), id, userId]
    );

    if (enrollment.rows.length > 0) {
      await fastify.pg.query('UPDATE courses SET enrollment_count = enrollment_count + 1 WHERE id = $1', [id]);
      syncCourseToMeili(id);
    }

    return course.rows[0];
  });

  // Toggle course visibility
  fastify.patch('/api/courses/:id/visibility', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const { is_public } = request.body as { is_public: boolean };

    const course = await fastify.pg.query('SELECT * FROM courses WHERE id = $1 AND user_id = $2', [id, userId]);
    if (course.rows.length === 0) return reply.code(404).send({ error: 'Course not found' });

    await fastify.pg.query(
      'UPDATE courses SET is_public = $1, updated_at = NOW() WHERE id = $2',
      [is_public, id]
    );

    syncCourseToMeili(id);

    return { success: true };
  });
}
