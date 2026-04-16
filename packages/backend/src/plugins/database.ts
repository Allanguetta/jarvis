import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

declare module 'fastify' {
  interface FastifyInstance {
    pg: pg.Pool;
  }
}

async function databasePlugin(fastify: FastifyInstance) {
  const pool = new Pool({ connectionString: env.DATABASE_URL });

  // Test connection
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    fastify.log.info('Database connected');
  } finally {
    client.release();
  }

  // Run migrations
  await migrate(pool);

  fastify.decorate('pg', pool);
  fastify.addHook('onClose', async () => {
    await pool.end();
  });
}

async function migrate(pool: pg.Pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'New Chat',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      sources JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
    CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(session_id, created_at);

    -- Auth: user_id column for session ownership
    ALTER TABLE sessions ADD COLUMN IF NOT EXISTS user_id TEXT;
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

    -- Phase 2: pgvector extension
    CREATE EXTENSION IF NOT EXISTS vector;

    -- Memories table
    CREATE TABLE IF NOT EXISTS memories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      memory_type TEXT NOT NULL CHECK (memory_type IN ('episodic', 'semantic', 'procedural', 'profile')),
      content TEXT NOT NULL,
      summary TEXT,
      embedding vector(1536),
      source_session_id TEXT,
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
    CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(user_id, memory_type);

    -- Documents table
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size_bytes INTEGER NOT NULL DEFAULT 0,
      chunk_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'ready', 'error')),
      error_message TEXT,
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);

    -- Document chunks table
    CREATE TABLE IF NOT EXISTS document_chunks (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      content TEXT NOT NULL,
      embedding vector(1536),
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_document_chunks_doc ON document_chunks(document_id);
    CREATE INDEX IF NOT EXISTS idx_document_chunks_user ON document_chunks(user_id);

    -- Canvases table
    CREATE TABLE IF NOT EXISTS canvases (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT 'Untitled Canvas',
      description TEXT,
      viewport JSONB DEFAULT '{"x": 0, "y": 0, "zoom": 1}',
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_canvases_user_id ON canvases(user_id);

    ALTER TABLE canvases ADD COLUMN IF NOT EXISTS session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_canvases_session ON canvases(session_id);

    -- Canvas nodes table
    CREATE TABLE IF NOT EXISTS canvas_nodes (
      id TEXT PRIMARY KEY,
      canvas_id TEXT NOT NULL REFERENCES canvases(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      node_type TEXT NOT NULL DEFAULT 'idea' CHECK (node_type IN ('idea', 'research', 'code', 'memory', 'web_result', 'warning')),
      label TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
      position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
      width DOUBLE PRECISION DEFAULT 250,
      height DOUBLE PRECISION DEFAULT 150,
      style JSONB DEFAULT '{}',
      data JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_canvas_nodes_canvas ON canvas_nodes(canvas_id);

    -- Canvas edges table
    CREATE TABLE IF NOT EXISTS canvas_edges (
      id TEXT PRIMARY KEY,
      canvas_id TEXT NOT NULL REFERENCES canvases(id) ON DELETE CASCADE,
      source_node_id TEXT NOT NULL REFERENCES canvas_nodes(id) ON DELETE CASCADE,
      target_node_id TEXT NOT NULL REFERENCES canvas_nodes(id) ON DELETE CASCADE,
      label TEXT,
      edge_type TEXT DEFAULT 'default',
      style JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_canvas_edges_canvas ON canvas_edges(canvas_id);

    -- Canvas sharing table (Phase 4)
    CREATE TABLE IF NOT EXISTS canvas_shares (
      id TEXT PRIMARY KEY,
      canvas_id TEXT NOT NULL REFERENCES canvases(id) ON DELETE CASCADE,
      shared_with_user_id TEXT NOT NULL,
      permission TEXT NOT NULL DEFAULT 'view' CHECK (permission IN ('view', 'edit')),
      shared_by_user_id TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_canvas_shares_canvas ON canvas_shares(canvas_id);
    CREATE INDEX IF NOT EXISTS idx_canvas_shares_user ON canvas_shares(shared_with_user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_canvas_shares_unique ON canvas_shares(canvas_id, shared_with_user_id);

    -- Notifications table (Phase 5)
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'system',
      priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
      read BOOLEAN NOT NULL DEFAULT FALSE,
      action_url TEXT,
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read) WHERE read = FALSE;

    -- User goals / deadlines (Phase 5)
    CREATE TABLE IF NOT EXISTS user_goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      deadline TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'overdue', 'cancelled')),
      priority TEXT NOT NULL DEFAULT 'normal',
      tags TEXT[] DEFAULT '{}',
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_user_goals_user ON user_goals(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_goals_deadline ON user_goals(user_id, deadline) WHERE status = 'active';

    -- Learning streaks (Phase 5)
    CREATE TABLE IF NOT EXISTS learning_streaks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      activity_date DATE NOT NULL,
      activity_type TEXT NOT NULL DEFAULT 'canvas',
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_streaks_unique ON learning_streaks(user_id, activity_date, activity_type);
    CREATE INDEX IF NOT EXISTS idx_learning_streaks_user ON learning_streaks(user_id, activity_date DESC);

    -- ==================== Study Buddy Tables ====================

    -- User profiles: XP, level, streak, daily goal
    CREATE TABLE IF NOT EXISTS user_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      display_name TEXT,
      xp INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1,
      streak_days INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      last_study_date DATE,
      daily_goal_minutes INTEGER NOT NULL DEFAULT 15,
      timezone TEXT NOT NULL DEFAULT 'UTC',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_user_profiles_user ON user_profiles(user_id);

    -- Courses: course metadata
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      source_type TEXT NOT NULL DEFAULT 'topic' CHECK (source_type IN ('document', 'topic', 'url', 'youtube', 'admin')),
      source_refs JSONB DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'active', 'completed', 'archived')),
      deadline DATE,
      daily_minutes INTEGER NOT NULL DEFAULT 15,
      total_concepts INTEGER NOT NULL DEFAULT 0,
      completed_concepts INTEGER NOT NULL DEFAULT 0,
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_courses_user ON courses(user_id);

    -- Topics: ordered units within a course
    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'available', 'in_progress', 'completed')),
      total_concepts INTEGER NOT NULL DEFAULT 0,
      completed_concepts INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_topics_course ON topics(course_id);

    -- Concepts: atomic learning units
    CREATE TABLE IF NOT EXISTS concepts (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      explanation TEXT NOT NULL,
      key_points JSONB DEFAULT '[]',
      order_index INTEGER NOT NULL DEFAULT 0,
      difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
      embedding vector(1536),
      source_chunks JSONB DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_concepts_topic ON concepts(topic_id);
    CREATE INDEX IF NOT EXISTS idx_concepts_course ON concepts(course_id);

    -- StudyForge: rich content blocks + quiz stored in concepts
    ALTER TABLE concepts ADD COLUMN IF NOT EXISTS diagram JSONB;
    ALTER TABLE concepts ADD COLUMN IF NOT EXISTS content_blocks JSONB;
    ALTER TABLE concepts ADD COLUMN IF NOT EXISTS quiz_questions JSONB;
    ALTER TABLE concepts ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER DEFAULT 5;

    -- Allow 'admin' source_type for uploaded courses
    ALTER TABLE courses DROP CONSTRAINT IF EXISTS courses_source_type_check;
    ALTER TABLE courses ADD CONSTRAINT courses_source_type_check CHECK (source_type IN ('document', 'topic', 'url', 'youtube', 'admin'));

    -- Course sharing
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS share_code TEXT UNIQUE;
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE;
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS experience_level TEXT DEFAULT 'beginner';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS learning_goal TEXT;
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS cover_color TEXT DEFAULT 'gold';

    -- Course enrollments (social learning)
    CREATE TABLE IF NOT EXISTS course_enrollments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('creator', 'member')),
      lessons_completed INTEGER NOT NULL DEFAULT 0,
      enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_enrollment_unique ON course_enrollments(user_id, course_id);
    CREATE INDEX IF NOT EXISTS idx_enrollment_user ON course_enrollments(user_id);

    -- Per-lesson progress
    CREATE TABLE IF NOT EXISTS lesson_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
      quiz_score DOUBLE PRECISION,
      quiz_answers JSONB,
      time_spent_seconds INTEGER NOT NULL DEFAULT 0,
      scroll_position DOUBLE PRECISION DEFAULT 0,
      started_at TIMESTAMPTZ,
      completed_at TIMESTAMPTZ
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_progress_unique ON lesson_progress(user_id, concept_id);
    CREATE INDEX IF NOT EXISTS idx_lesson_progress_course ON lesson_progress(user_id, course_id);

    -- Lesson discussions
    CREATE TABLE IF NOT EXISTS lesson_discussions (
      id TEXT PRIMARY KEY,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      parent_id TEXT REFERENCES lesson_discussions(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_discussions_lesson ON lesson_discussions(concept_id, created_at);

    -- Questions: quiz questions linked to concepts
    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'fill_blank', 'true_false', 'matching')),
      question_text TEXT NOT NULL,
      options JSONB DEFAULT '[]',
      correct_answer TEXT NOT NULL,
      explanation TEXT,
      difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_questions_concept ON questions(concept_id);
    CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic_id);

    -- Flashcards: SM-2 spaced repetition
    CREATE TABLE IF NOT EXISTS flashcards (
      id TEXT PRIMARY KEY,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      ease_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
      interval_days INTEGER NOT NULL DEFAULT 0,
      repetitions INTEGER NOT NULL DEFAULT 0,
      next_review_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_reviewed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_flashcards_user_due ON flashcards(user_id, next_review_date);
    CREATE INDEX IF NOT EXISTS idx_flashcards_course ON flashcards(course_id);

    -- Retrieval practice: prompt sets (cached per user+topic)
    CREATE TABLE IF NOT EXISTS retrieval_prompt_sets (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      prompts JSONB NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_rps_user_topic ON retrieval_prompt_sets(user_id, topic_id);

    -- Retrieval practice: sessions with SM-2 scheduling
    CREATE TABLE IF NOT EXISTS retrieval_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      prompt_set_id TEXT NOT NULL REFERENCES retrieval_prompt_sets(id) ON DELETE CASCADE,
      responses JSONB DEFAULT '[]',
      evaluations JSONB DEFAULT '[]',
      total_coverage INTEGER NOT NULL DEFAULT 0,
      ease_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
      interval_days INTEGER NOT NULL DEFAULT 1,
      repetitions INTEGER NOT NULL DEFAULT 0,
      next_practice_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_rs_user_due ON retrieval_sessions(user_id, next_practice_date);
    CREATE INDEX IF NOT EXISTS idx_rs_course ON retrieval_sessions(user_id, course_id);

    -- Study sessions: per-session tracking
    CREATE TABLE IF NOT EXISTS study_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      session_type TEXT NOT NULL DEFAULT 'lesson' CHECK (session_type IN ('lesson', 'quiz', 'flashcard', 'retrieval', 'review', 'chat')),
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      ended_at TIMESTAMPTZ,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      questions_answered INTEGER NOT NULL DEFAULT 0,
      questions_correct INTEGER NOT NULL DEFAULT 0,
      concepts_covered JSONB DEFAULT '[]',
      metadata JSONB DEFAULT '{}'
    );

    CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id, started_at DESC);
    CREATE INDEX IF NOT EXISTS idx_study_sessions_course ON study_sessions(course_id);

    -- Concept mastery: per-user per-concept mastery tracking
    CREATE TABLE IF NOT EXISTS concept_mastery (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      mastery_level DOUBLE PRECISION NOT NULL DEFAULT 0,
      times_studied INTEGER NOT NULL DEFAULT 0,
      times_correct INTEGER NOT NULL DEFAULT 0,
      times_incorrect INTEGER NOT NULL DEFAULT 0,
      struggling BOOLEAN NOT NULL DEFAULT FALSE,
      last_studied_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_concept_mastery_unique ON concept_mastery(user_id, concept_id);
    CREATE INDEX IF NOT EXISTS idx_concept_mastery_struggling ON concept_mastery(user_id, struggling) WHERE struggling = TRUE;

    -- Daily plans: generated daily study plans
    CREATE TABLE IF NOT EXISTS daily_plans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan_date DATE NOT NULL,
      target_minutes INTEGER NOT NULL DEFAULT 15,
      actual_minutes INTEGER NOT NULL DEFAULT 0,
      target_concepts JSONB DEFAULT '[]',
      completed_concepts JSONB DEFAULT '[]',
      review_concepts JSONB DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_plans_unique ON daily_plans(user_id, plan_date);

    -- XP ledger: audit trail of all XP awards
    CREATE TABLE IF NOT EXISTS xp_ledger (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'study',
      source_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_xp_ledger_user ON xp_ledger(user_id, created_at DESC);

    -- ==================== Knowledge Graph Tables ====================

    -- KG entities
    CREATE TABLE IF NOT EXISTS kg_entities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      entity_type TEXT NOT NULL DEFAULT 'other' CHECK (entity_type IN ('person', 'technology', 'concept', 'place', 'organization', 'project', 'event', 'other')),
      description TEXT NOT NULL DEFAULT '',
      properties JSONB DEFAULT '{}',
      embedding vector(1536),
      mention_count INTEGER NOT NULL DEFAULT 1,
      first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_kg_entities_user ON kg_entities(user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_kg_entities_dedup ON kg_entities(user_id, lower(name), entity_type);

    -- KG relationships
    CREATE TABLE IF NOT EXISTS kg_relationships (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      source_entity_id TEXT NOT NULL REFERENCES kg_entities(id) ON DELETE CASCADE,
      target_entity_id TEXT NOT NULL REFERENCES kg_entities(id) ON DELETE CASCADE,
      relationship_type TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      strength DOUBLE PRECISION NOT NULL DEFAULT 0.1,
      properties JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_kg_relationships_user ON kg_relationships(user_id);
    CREATE INDEX IF NOT EXISTS idx_kg_relationships_source ON kg_relationships(source_entity_id);
    CREATE INDEX IF NOT EXISTS idx_kg_relationships_target ON kg_relationships(target_entity_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_kg_relationships_dedup ON kg_relationships(user_id, source_entity_id, target_entity_id, relationship_type);

    -- KG entity sources (provenance)
    CREATE TABLE IF NOT EXISTS kg_entity_sources (
      id SERIAL PRIMARY KEY,
      entity_id TEXT NOT NULL REFERENCES kg_entities(id) ON DELETE CASCADE,
      session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
      message_id TEXT,
      excerpt TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_kg_entity_sources_entity ON kg_entity_sources(entity_id);

    -- KG entity to canvas node links
    CREATE TABLE IF NOT EXISTS kg_entity_canvas_links (
      entity_id TEXT NOT NULL REFERENCES kg_entities(id) ON DELETE CASCADE,
      canvas_node_id TEXT NOT NULL REFERENCES canvas_nodes(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (entity_id, canvas_node_id)
    );

    -- ==================== Adaptive Engine Tables ====================

    -- BKT parameters: per-student per-concept knowledge state
    CREATE TABLE IF NOT EXISTS bkt_params (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      p_know DOUBLE PRECISION NOT NULL DEFAULT 0.3,
      p_learn DOUBLE PRECISION NOT NULL DEFAULT 0.1,
      p_slip DOUBLE PRECISION NOT NULL DEFAULT 0.1,
      p_guess DOUBLE PRECISION NOT NULL DEFAULT 0.2,
      p_forget DOUBLE PRECISION NOT NULL DEFAULT 0.005,
      last_practiced_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_bkt_params_unique ON bkt_params(user_id, concept_id);
    CREATE INDEX IF NOT EXISTS idx_bkt_params_user ON bkt_params(user_id);

    -- IRT parameters: per-question psychometric calibration
    CREATE TABLE IF NOT EXISTS irt_params (
      id TEXT PRIMARY KEY,
      question_id TEXT NOT NULL,
      difficulty DOUBLE PRECISION NOT NULL DEFAULT 0.0,
      discrimination DOUBLE PRECISION NOT NULL DEFAULT 1.0,
      guessing DOUBLE PRECISION NOT NULL DEFAULT 0.25,
      response_count INTEGER NOT NULL DEFAULT 0,
      calibrated BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_irt_params_question ON irt_params(question_id);

    -- Adaptive quiz sessions (CAT)
    CREATE TABLE IF NOT EXISTS adaptive_quiz_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
      theta_estimate DOUBLE PRECISION NOT NULL DEFAULT 0.0,
      theta_se DOUBLE PRECISION NOT NULL DEFAULT 2.0,
      items_administered JSONB DEFAULT '[]',
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ,
      final_ability DOUBLE PRECISION,
      final_ability_ci_lower DOUBLE PRECISION,
      final_ability_ci_upper DOUBLE PRECISION,
      termination_reason TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_adaptive_quiz_user ON adaptive_quiz_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_adaptive_quiz_course ON adaptive_quiz_sessions(course_id);

    -- Concept prerequisites: directed prerequisite graph
    CREATE TABLE IF NOT EXISTS concept_prerequisites (
      id TEXT PRIMARY KEY,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      prerequisite_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      strength DOUBLE PRECISION NOT NULL DEFAULT 1.0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_prereqs_unique ON concept_prerequisites(concept_id, prerequisite_id);
    CREATE INDEX IF NOT EXISTS idx_prereqs_concept ON concept_prerequisites(concept_id);
    CREATE INDEX IF NOT EXISTS idx_prereqs_prereq ON concept_prerequisites(prerequisite_id);

    -- Concept review schedule: SM-2 at the concept level
    CREATE TABLE IF NOT EXISTS concept_review_schedule (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      ease_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
      interval_days INTEGER NOT NULL DEFAULT 1,
      repetitions INTEGER NOT NULL DEFAULT 0,
      next_review_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_reviewed_at TIMESTAMPTZ,
      leech_count INTEGER NOT NULL DEFAULT 0,
      is_leech BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_review_schedule_unique ON concept_review_schedule(user_id, concept_id);
    CREATE INDEX IF NOT EXISTS idx_review_schedule_due ON concept_review_schedule(user_id, next_review_date);
    CREATE INDEX IF NOT EXISTS idx_review_schedule_leech ON concept_review_schedule(user_id, is_leech) WHERE is_leech = TRUE;

    -- Student ability estimates: EAP/MLE estimates per student per course
    CREATE TABLE IF NOT EXISTS student_ability (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      theta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
      theta_se DOUBLE PRECISION NOT NULL DEFAULT 2.0,
      responses_count INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_student_ability_unique ON student_ability(user_id, course_id);

    -- ==================== Magic Notes ====================

    CREATE TABLE IF NOT EXISTS magic_notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      key_points JSONB DEFAULT '[]',
      definitions JSONB DEFAULT '[]',
      formulas JSONB DEFAULT '[]',
      connections JSONB DEFAULT '[]',
      cheat_sheet TEXT NOT NULL DEFAULT '',
      annotations TEXT,
      review_flagged BOOLEAN NOT NULL DEFAULT FALSE,
      flashcards_generated BOOLEAN NOT NULL DEFAULT FALSE,
      generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_magic_notes_unique ON magic_notes(user_id, concept_id);
    CREATE INDEX IF NOT EXISTS idx_magic_notes_user ON magic_notes(user_id, generated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_magic_notes_course ON magic_notes(user_id, course_id);
    CREATE INDEX IF NOT EXISTS idx_magic_notes_review ON magic_notes(user_id, review_flagged) WHERE review_flagged = TRUE;

    -- ==================== Concept Exercises (cached generated exercises) ====================

    CREATE TABLE IF NOT EXISTS concept_exercises (
      id TEXT PRIMARY KEY,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      exercises JSONB NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_concept_exercises_unique ON concept_exercises(user_id, concept_id);
    CREATE INDEX IF NOT EXISTS idx_concept_exercises_course ON concept_exercises(user_id, course_id);

    -- ==================== Lesson Chat ====================

    CREATE TABLE IF NOT EXISTS lesson_chat_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      highlighted_text TEXT,
      mode TEXT NOT NULL DEFAULT 'direct',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_lesson_chat_user_concept ON lesson_chat_messages(user_id, concept_id, created_at ASC);

    -- ==================== Teach Back ====================

    CREATE TABLE IF NOT EXISTS teach_back_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      concept_id TEXT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      explanation TEXT NOT NULL,
      accuracy_score INTEGER,
      completeness_score INTEGER,
      clarity_score INTEGER,
      overall_score INTEGER,
      feedback TEXT,
      misconceptions JSONB DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_teach_back_user_concept ON teach_back_attempts(user_id, concept_id, created_at DESC);

    -- ==================== Attention Protection ====================

    CREATE TABLE IF NOT EXISTS session_time_tracking (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      tracking_date DATE NOT NULL,
      total_active_seconds INTEGER NOT NULL DEFAULT 0,
      session_count INTEGER NOT NULL DEFAULT 0,
      break_count INTEGER NOT NULL DEFAULT 0,
      last_activity_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_time_tracking_unique ON session_time_tracking(user_id, tracking_date);

    CREATE TABLE IF NOT EXISTS attention_settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      session_limit_minutes INTEGER NOT NULL DEFAULT 25,
      break_duration_minutes INTEGER NOT NULL DEFAULT 5,
      daily_limit_minutes INTEGER NOT NULL DEFAULT 120,
      break_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      daily_done_screen_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Create vector indexes separately (these may fail on first run if no data, that's fine)
  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_memories_embedding ON memories
        USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
    `);
  } catch {
    // IVFFlat needs data to build; will succeed after first inserts
  }

  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding ON document_chunks
        USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
    `);
  } catch {
    // IVFFlat needs data to build; will succeed after first inserts
  }

  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_concepts_embedding ON concepts
        USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
    `);
  } catch {
    // IVFFlat needs data to build; will succeed after first inserts
  }

  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_kg_entities_embedding ON kg_entities
        USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
    `);
  } catch {
    // IVFFlat needs data to build; will succeed after first inserts
  }

  // ── Migrations for existing databases ──
  try {
    await pool.query(`ALTER TABLE lesson_chat_messages ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'direct'`);
    await pool.query(`ALTER TABLE courses ADD COLUMN IF NOT EXISTS enrollment_count INTEGER NOT NULL DEFAULT 0`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_courses_public_active ON courses(is_public, status) WHERE is_public = TRUE AND status = 'active'`);
  } catch { /* column may already exist */ }

  // ── Performance indexes ──
  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_concepts_user_topic ON concepts(user_id, topic_id);
      CREATE INDEX IF NOT EXISTS idx_topics_user_course ON topics(user_id, course_id);
      CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_status ON lesson_progress(user_id, status);
      CREATE INDEX IF NOT EXISTS idx_study_sessions_user_course_date ON study_sessions(user_id, course_id, started_at DESC);
      CREATE INDEX IF NOT EXISTS idx_concept_mastery_user_course ON concept_mastery(user_id, course_id);
      CREATE INDEX IF NOT EXISTS idx_questions_topic_user ON questions(topic_id, user_id);
    `);
  } catch { /* indexes may already exist */ }
}

export default fp(databasePlugin);
