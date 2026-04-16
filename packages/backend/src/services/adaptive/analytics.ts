/**
 * ProgressAnalytics
 *
 * Computes dashboard data for students and instructors:
 *  – Knowledge map: concept graph with mastery colours
 *  – Learning velocity: rolling 7-day correct-answer rate
 *  – Predicted time to mastery per topic
 *  – Strength / weakness identification
 *  – Class-wide aggregate analytics for instructors
 */

import pg from 'pg';
import { applyForgetting } from './bkt.js';

// ── Types ──────────────────────────────────────────────────────────────────

export interface KnowledgeMapNode {
  id:           string;
  title:        string;
  topicTitle:   string;
  topicId:      string;
  mastery:      number;      // 0–1 (BKT P(L) with forgetting applied)
  masteryRaw:   number;      // stored P(L) without forgetting
  status:       'not_started' | 'learning' | 'developing' | 'mastered' | 'forgotten';
  difficulty:   number;      // 1–5
  orderIndex:   number;
  timesStudied: number;
  isLeech:      boolean;
  prerequisites: string[];   // array of concept IDs
}

export interface KnowledgeMapEdge {
  source: string;
  target: string;
  type:   'prerequisite';
}

export interface KnowledgeMap {
  nodes: KnowledgeMapNode[];
  edges: KnowledgeMapEdge[];
  summary: {
    totalConcepts:   number;
    mastered:        number;
    learning:        number;
    notStarted:      number;
    struggling:      number;
    avgMastery:      number;
    completionPct:   number;
  };
}

export interface LearningVelocityPoint {
  date:        string;  // ISO date
  correctRate: number;  // 0–1 rolling rate
  questionsAnswered: number;
  masteryAvg:  number;
}

export interface TopicTimeEstimate {
  topicId:     string;
  topicTitle:  string;
  daysToMastery: number;
  masteryNow:  number;
  conceptsLeft: number;
}

export interface StudentAnalytics {
  knowledgeMap:    KnowledgeMap;
  velocity:        LearningVelocityPoint[];
  timeEstimates:   TopicTimeEstimate[];
  strengths:       Array<{ conceptId: string; title: string; mastery: number }>;
  weaknesses:      Array<{ conceptId: string; title: string; mastery: number }>;
  ability:         { theta: number; se: number; label: string };
  streakDays:      number;
  totalStudyMinutes: number;
}

export interface ClassAnalytics {
  courseId:        string;
  courseTitle:     string;
  enrolledCount:   number;
  avgMastery:      number;
  conceptHeatmap:  Array<{ conceptId: string; title: string; avgMastery: number; strugglingCount: number }>;
  topPerformers:   Array<{ userId: string; avgMastery: number; completionPct: number }>;
  atRisk:          Array<{ userId: string; avgMastery: number; lastActive: string }>;
  completionDist:  Array<{ range: string; count: number }>;
}

// ── Knowledge map ──────────────────────────────────────────────────────────

export async function buildKnowledgeMap(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<KnowledgeMap> {
  const conceptsResult = await pool.query(
    `SELECT c.id, c.title, c.difficulty, c.order_index,
            c.topic_id, t.title as topic_title,
            b.p_know, b.p_forget, b.p_slip, b.p_guess, b.p_learn, b.last_practiced_at,
            COALESCE(cm.mastery_level, 0) as mastery_legacy,
            COALESCE(cm.times_studied, 0) as times_studied,
            COALESCE(crs.is_leech, FALSE) as is_leech
     FROM concepts c
     JOIN topics t ON c.topic_id = t.id
     LEFT JOIN bkt_params b ON b.concept_id = c.id AND b.user_id = $1
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     LEFT JOIN concept_review_schedule crs ON crs.concept_id = c.id AND crs.user_id = $1
     WHERE c.course_id = $2
     ORDER BY t.order_index, c.order_index`,
    [userId, courseId],
  );

  const prereqResult = await pool.query(
    `SELECT concept_id, prerequisite_id
     FROM concept_prerequisites WHERE course_id = $1`,
    [courseId],
  );

  // Build adjacency list
  const prereqsByNode = new Map<string, string[]>();
  for (const r of prereqResult.rows) {
    if (!prereqsByNode.has(r.concept_id)) prereqsByNode.set(r.concept_id, []);
    prereqsByNode.get(r.concept_id)!.push(r.prerequisite_id);
  }

  const nodes: KnowledgeMapNode[] = conceptsResult.rows.map((row) => {
    // Apply forgetting if BKT params exist
    let mastery = parseFloat(row.mastery_legacy);
    if (row.p_know != null) {
      const bkt = {
        pKnow:   row.p_know,
        pLearn:  row.p_learn,
        pSlip:   row.p_slip,
        pGuess:  row.p_guess,
        pForget: row.p_forget,
        lastPracticedAt: row.last_practiced_at ? new Date(row.last_practiced_at) : undefined,
      };
      mastery = applyForgetting(bkt);
    }

    const status =
      mastery === 0                       ? 'not_started'
      : mastery < 0.4                     ? 'learning'
      : mastery < 0.65                    ? 'developing'
      : mastery >= 0.8                    ? 'mastered'
      : row.last_practiced_at &&
        daysSince(new Date(row.last_practiced_at)) > 30 ? 'forgotten'
      : 'developing';

    return {
      id:            row.id,
      title:         row.title,
      topicTitle:    row.topic_title,
      topicId:       row.topic_id,
      mastery:       Math.round(mastery * 1000) / 1000,
      masteryRaw:    row.p_know ?? mastery,
      status,
      difficulty:    row.difficulty,
      orderIndex:    row.order_index,
      timesStudied:  parseInt(row.times_studied),
      isLeech:       row.is_leech,
      prerequisites: prereqsByNode.get(row.id) ?? [],
    };
  });

  const edges: KnowledgeMapEdge[] = prereqResult.rows.map((r) => ({
    source: r.prerequisite_id,
    target: r.concept_id,
    type:   'prerequisite' as const,
  }));

  const mastered    = nodes.filter((n) => n.status === 'mastered').length;
  const learning    = nodes.filter((n) => n.status === 'learning' || n.status === 'developing').length;
  const notStarted  = nodes.filter((n) => n.status === 'not_started').length;
  const struggling  = nodes.filter((n) => n.mastery > 0 && n.mastery < 0.4).length;
  const avgMastery  = nodes.length > 0
    ? nodes.reduce((s, n) => s + n.mastery, 0) / nodes.length
    : 0;

  return {
    nodes,
    edges,
    summary: {
      totalConcepts:  nodes.length,
      mastered,
      learning,
      notStarted,
      struggling,
      avgMastery:     Math.round(avgMastery * 100) / 100,
      completionPct:  nodes.length > 0 ? Math.round((mastered / nodes.length) * 100) : 0,
    },
  };
}

// ── Learning velocity ──────────────────────────────────────────────────────

export async function getLearningVelocity(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
  days      = 30,
): Promise<LearningVelocityPoint[]> {
  const result = await pool.query(
    `SELECT
       DATE(started_at) as day,
       SUM(questions_answered) as total_q,
       SUM(questions_correct)  as correct_q
     FROM study_sessions
     WHERE user_id = $1 AND course_id = $2
       AND started_at >= NOW() - INTERVAL '${days} days'
     GROUP BY DATE(started_at)
     ORDER BY day`,
    [userId, courseId],
  );

  // Fill gaps with zeros and compute rolling average
  const masteryByDate = await pool.query(
    `SELECT DATE(updated_at) as day, AVG(mastery_level) as avg_mastery
     FROM concept_mastery
     WHERE user_id = $1 AND course_id = $2
       AND updated_at >= NOW() - INTERVAL '${days} days'
     GROUP BY DATE(updated_at)
     ORDER BY day`,
    [userId, courseId],
  );

  const masteryMap = new Map<string, number>(
    masteryByDate.rows.map((r) => [r.day.toISOString().slice(0, 10), parseFloat(r.avg_mastery)]),
  );

  return result.rows.map((r) => {
    const total   = parseInt(r.total_q);
    const correct = parseInt(r.correct_q);
    const day     = r.day.toISOString().slice(0, 10);
    return {
      date:             day,
      correctRate:      total > 0 ? Math.round((correct / total) * 100) / 100 : 0,
      questionsAnswered: total,
      masteryAvg:       Math.round((masteryMap.get(day) ?? 0) * 100) / 100,
    };
  });
}

// ── Predicted time to mastery ──────────────────────────────────────────────

export async function getTimeToMastery(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<TopicTimeEstimate[]> {
  const result = await pool.query(
    `SELECT t.id, t.title,
            COUNT(c.id) as total_concepts,
            COUNT(c.id) FILTER (WHERE COALESCE(cm.mastery_level, 0) >= 0.8) as mastered_count,
            AVG(COALESCE(cm.mastery_level, 0)) as avg_mastery
     FROM topics t
     JOIN concepts c ON c.topic_id = t.id
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     WHERE t.course_id = $2
     GROUP BY t.id, t.title
     ORDER BY t.order_index`,
    [userId, courseId],
  );

  // Estimate learning rate from recent sessions
  const rateResult = await pool.query(
    `SELECT SUM(questions_answered) as total, SUM(questions_correct) as correct,
            COUNT(DISTINCT DATE(started_at)) as active_days
     FROM study_sessions
     WHERE user_id = $1 AND course_id = $2
       AND started_at >= NOW() - INTERVAL '14 days'`,
    [userId, courseId],
  );

  const rate   = rateResult.rows[0];
  const activeDays  = parseInt(rate?.active_days ?? '1') || 1;
  const accuracy    = rate?.total > 0 ? rate.correct / rate.total : 0.6;

  return result.rows.map((row) => {
    const total       = parseInt(row.total_concepts);
    const mastered    = parseInt(row.mastered_count);
    const left        = total - mastered;
    const avgMastery  = parseFloat(row.avg_mastery);

    // Heuristic: each concept takes ~(1 / learningRate) active days
    // learningRate = fraction of concepts mastered per active day
    const learnRate  = activeDays > 0 && mastered > 0
      ? mastered / activeDays
      : 0.5;
    const daysToMastery = learnRate > 0 ? Math.ceil(left / learnRate) : left * 3;

    return {
      topicId:      row.id,
      topicTitle:   row.title,
      daysToMastery: Math.min(daysToMastery, 365),
      masteryNow:   Math.round(avgMastery * 100) / 100,
      conceptsLeft: left,
    };
  });
}

// ── Strengths & weaknesses ─────────────────────────────────────────────────

export async function getStrengthsAndWeaknesses(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<{
  strengths:  Array<{ conceptId: string; title: string; mastery: number }>;
  weaknesses: Array<{ conceptId: string; title: string; mastery: number }>;
}> {
  const result = await pool.query(
    `SELECT c.id, c.title, cm.mastery_level, cm.times_studied
     FROM concept_mastery cm
     JOIN concepts c ON cm.concept_id = c.id
     WHERE cm.user_id = $1 AND c.course_id = $2 AND cm.times_studied > 0
     ORDER BY cm.mastery_level DESC`,
    [userId, courseId],
  );

  const all = result.rows.map((r) => ({
    conceptId: r.id,
    title:     r.title,
    mastery:   Math.round(parseFloat(r.mastery_level) * 100) / 100,
  }));

  return {
    strengths:  all.slice(0, 5),
    weaknesses: all.slice(-5).reverse(),
  };
}

// ── Class analytics ────────────────────────────────────────────────────────

export async function getClassAnalytics(
  pool:     pg.Pool,
  courseId: string,
): Promise<ClassAnalytics> {
  const course = await pool.query('SELECT title FROM courses WHERE id = $1', [courseId]);

  // Enrollment count
  const enrollResult = await pool.query(
    'SELECT COUNT(DISTINCT user_id)::int as cnt FROM concept_mastery WHERE course_id = $1',
    [courseId],
  );

  // Per-concept stats
  const conceptResult = await pool.query(
    `SELECT c.id, c.title,
            AVG(cm.mastery_level) as avg_mastery,
            COUNT(*) FILTER (WHERE cm.struggling = TRUE) as struggling_count
     FROM concepts c
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id
     WHERE c.course_id = $1
     GROUP BY c.id, c.title
     ORDER BY avg_mastery ASC NULLS LAST`,
    [courseId],
  );

  // Per-student overall mastery
  const studentResult = await pool.query(
    `SELECT user_id,
            AVG(mastery_level) as avg_mastery,
            COUNT(*) FILTER (WHERE mastery_level >= 0.8) as mastered,
            COUNT(*) as total,
            MAX(last_studied_at) as last_active
     FROM concept_mastery
     WHERE course_id = $1
     GROUP BY user_id
     ORDER BY avg_mastery DESC`,
    [courseId],
  );

  const students = studentResult.rows.map((r) => ({
    userId:        r.user_id,
    avgMastery:    Math.round(parseFloat(r.avg_mastery) * 100) / 100,
    completionPct: Math.round((parseInt(r.mastered) / parseInt(r.total)) * 100),
    lastActive:    r.last_active?.toISOString() ?? '',
  }));

  // Completion distribution buckets
  const buckets = [
    { range: '0–25%', count: 0 },
    { range: '26–50%', count: 0 },
    { range: '51–75%', count: 0 },
    { range: '76–100%', count: 0 },
  ];
  for (const s of students) {
    if (s.completionPct <= 25) buckets[0].count++;
    else if (s.completionPct <= 50) buckets[1].count++;
    else if (s.completionPct <= 75) buckets[2].count++;
    else buckets[3].count++;
  }

  const avgMastery = students.length > 0
    ? students.reduce((s, u) => s + u.avgMastery, 0) / students.length
    : 0;

  const atRisk = students
    .filter((s) => s.avgMastery < 0.4)
    .slice(0, 10)
    .map((s) => ({ userId: s.userId, avgMastery: s.avgMastery, lastActive: s.lastActive }));

  return {
    courseId,
    courseTitle:   course.rows[0]?.title ?? '',
    enrolledCount: enrollResult.rows[0]?.cnt ?? 0,
    avgMastery:    Math.round(avgMastery * 100) / 100,
    conceptHeatmap: conceptResult.rows.map((r) => ({
      conceptId:       r.id,
      title:           r.title,
      avgMastery:      r.avg_mastery != null ? Math.round(parseFloat(r.avg_mastery) * 100) / 100 : 0,
      strugglingCount: parseInt(r.struggling_count),
    })),
    topPerformers: students.slice(0, 5),
    atRisk,
    completionDist: buckets,
  };
}

// ── Full student analytics ─────────────────────────────────────────────────

export async function getStudentAnalytics(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<StudentAnalytics> {
  const [knowledgeMap, velocity, timeEstimates, { strengths, weaknesses }] = await Promise.all([
    buildKnowledgeMap(pool, userId, courseId),
    getLearningVelocity(pool, userId, courseId),
    getTimeToMastery(pool, userId, courseId),
    getStrengthsAndWeaknesses(pool, userId, courseId),
  ]);

  // Ability estimate
  const abilityRow = await pool.query(
    'SELECT theta, theta_se FROM student_ability WHERE user_id = $1 AND course_id = $2',
    [userId, courseId],
  );
  const theta = abilityRow.rows[0]?.theta ?? 0;
  const se    = abilityRow.rows[0]?.theta_se ?? 2;

  const abilityLabel =
    theta >= 2   ? 'Expert'
    : theta >= 1  ? 'Advanced'
    : theta >= 0  ? 'Intermediate'
    : theta >= -1 ? 'Developing'
    : 'Beginner';

  // Streak
  const streakRow = await pool.query(
    'SELECT streak_days FROM user_profiles WHERE user_id = $1',
    [userId],
  );

  // Total study time
  const timeRow = await pool.query(
    `SELECT COALESCE(SUM(duration_seconds) / 60, 0)::int as total_min
     FROM study_sessions WHERE user_id = $1 AND course_id = $2`,
    [userId, courseId],
  );

  return {
    knowledgeMap,
    velocity,
    timeEstimates,
    strengths,
    weaknesses,
    ability: { theta, se, label: abilityLabel },
    streakDays:         streakRow.rows[0]?.streak_days ?? 0,
    totalStudyMinutes:  timeRow.rows[0]?.total_min ?? 0,
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────

function daysSince(date: Date): number {
  return (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
}
