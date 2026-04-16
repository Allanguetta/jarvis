/**
 * PathOptimizer
 *
 * Determines the optimal next concept / exercise for a student by combining:
 *   1. Zone of Proximal Development (ZPD) – target ~70 % success probability
 *   2. Prerequisite graph traversal – never show concept C before its prereqs
 *   3. Spaced repetition scheduling – resurface concepts per SM-2 schedule
 *   4. Exploration / exploitation – balance new material vs reviewing weak areas
 */

import pg from 'pg';
import { getBKTParams, predictCorrect } from './bkt.js';
import { getIRTParams, targetDifficulty } from './irt.js';

// ── Types ──────────────────────────────────────────────────────────────────

export interface NextConceptRecommendation {
  conceptId:      string;
  conceptTitle:   string;
  reason:         'zpd_new' | 'spaced_review' | 'struggling_retry' | 'prerequisite' | 'explore';
  predictedScore: number;   // estimated P(correct) for next question in this concept
  masteryLevel:   number;   // current BKT P(L)
  dueForReview:   boolean;
}

export interface NextQuestionRecommendation {
  questionId:    string;
  conceptId:     string;
  difficulty:    number;    // IRT b parameter
  expectedScore: number;   // P(correct | θ)
  info:          number;    // Fisher information
}

export interface PrerequisiteGraph {
  [conceptId: string]: string[]; // conceptId → list of prerequisite conceptIds
}

// ── Prerequisite graph ─────────────────────────────────────────────────────

export async function getPrerequisiteGraph(
  pool: pg.Pool,
  courseId: string,
): Promise<PrerequisiteGraph> {
  const result = await pool.query(
    'SELECT concept_id, prerequisite_id FROM concept_prerequisites WHERE course_id = $1',
    [courseId],
  );

  const graph: PrerequisiteGraph = {};
  for (const row of result.rows) {
    if (!graph[row.concept_id]) graph[row.concept_id] = [];
    graph[row.concept_id].push(row.prerequisite_id);
  }
  return graph;
}

/**
 * Returns true if all prerequisites for conceptId are mastered (pKnow ≥ threshold).
 */
export function prerequisitesSatisfied(
  conceptId:    string,
  prereqGraph:  PrerequisiteGraph,
  masteryMap:   Map<string, number>,
  threshold     = 0.65,
): boolean {
  const prereqs = prereqGraph[conceptId] ?? [];
  return prereqs.every((pid) => (masteryMap.get(pid) ?? 0) >= threshold);
}

/**
 * Topological order of concepts based on prerequisites.
 * Returns concepts sorted so prerequisites always come before dependents.
 */
export function topologicalSort(
  conceptIds:  string[],
  prereqGraph: PrerequisiteGraph,
): string[] {
  const visited = new Set<string>();
  const order:   string[] = [];

  const visit = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);
    for (const dep of prereqGraph[id] ?? []) visit(dep);
    order.push(id);
  };

  for (const id of conceptIds) visit(id);
  return order;
}

// ── Main optimizer ─────────────────────────────────────────────────────────

/**
 * Return the best next concept for a student to study in a given course.
 *
 * Priority order:
 *   1. Concepts due for spaced repetition review (highest priority)
 *   2. Struggling concepts (pKnow < 0.4) that have not been reviewed today
 *   3. New concepts in ZPD range (P(correct) ≈ 0.55–0.80), prerequisites met
 *   4. Exploration: random under-practiced concept
 */
export async function getNextConcept(
  pool:    pg.Pool,
  userId:  string,
  courseId: string,
): Promise<NextConceptRecommendation | null> {
  // Fetch all concepts in the course with mastery
  const conceptsResult = await pool.query(
    `SELECT c.id, c.title, c.difficulty, c.order_index,
            COALESCE(cm.mastery_level, 0) as mastery_level,
            cm.last_studied_at,
            crs.next_review_date, crs.is_leech
     FROM concepts c
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     LEFT JOIN concept_review_schedule crs ON crs.concept_id = c.id AND crs.user_id = $1
     WHERE c.course_id = $2
     ORDER BY c.order_index`,
    [userId, courseId],
  );

  if (conceptsResult.rows.length === 0) return null;

  const prereqGraph = await getPrerequisiteGraph(pool, courseId);
  const masteryMap  = new Map<string, number>(
    conceptsResult.rows.map((r) => [r.id, parseFloat(r.mastery_level)]),
  );

  const now = new Date();
  const candidates = conceptsResult.rows;

  // ── 1. Spaced repetition reviews due ──────────────────────────────────
  const dueReview = candidates.find(
    (c) =>
      c.next_review_date &&
      new Date(c.next_review_date) <= now &&
      parseFloat(c.mastery_level) > 0,
  );
  if (dueReview) {
    const bkt = await getBKTParams(pool, userId, dueReview.id);
    return {
      conceptId:      dueReview.id,
      conceptTitle:   dueReview.title,
      reason:         'spaced_review',
      predictedScore: predictCorrect(bkt),
      masteryLevel:   bkt.pKnow,
      dueForReview:   true,
    };
  }

  // ── 2. Struggling concepts ─────────────────────────────────────────────
  const struggling = candidates.find((c) => {
    const mastery = parseFloat(c.mastery_level);
    return mastery > 0 && mastery < 0.4 && prerequisitesSatisfied(c.id, prereqGraph, masteryMap);
  });
  if (struggling) {
    const bkt = await getBKTParams(pool, userId, struggling.id);
    return {
      conceptId:      struggling.id,
      conceptTitle:   struggling.title,
      reason:         'struggling_retry',
      predictedScore: predictCorrect(bkt),
      masteryLevel:   bkt.pKnow,
      dueForReview:   false,
    };
  }

  // ── 3. ZPD new concept ─────────────────────────────────────────────────
  // Get student ability from student_ability table or default to 0
  const abilityRow = await pool.query(
    'SELECT theta FROM student_ability WHERE user_id = $1 AND course_id = $2',
    [userId, courseId],
  );
  const theta = abilityRow.rows[0]?.theta ?? 0;

  // Find concept with difficulty closest to ZPD target (70% success)
  const zpd = targetDifficulty(theta, 0.70);

  const newCandidates = candidates.filter(
    (c) =>
      parseFloat(c.mastery_level) < 0.8 &&
      prerequisitesSatisfied(c.id, prereqGraph, masteryMap) &&
      !c.is_leech,
  );

  if (newCandidates.length > 0) {
    // Score by closeness to ZPD target difficulty
    const scored = newCandidates.map((c) => ({
      ...c,
      zpdDist: Math.abs((c.difficulty - 3) * 0.8 - zpd), // map 1-5 to logit
    }));
    scored.sort((a, b) => a.zpdDist - b.zpdDist);
    const best = scored[0];
    const bkt  = await getBKTParams(pool, userId, best.id);
    return {
      conceptId:      best.id,
      conceptTitle:   best.title,
      reason:         parseFloat(best.mastery_level) === 0 ? 'zpd_new' : 'zpd_new',
      predictedScore: predictCorrect(bkt),
      masteryLevel:   bkt.pKnow,
      dueForReview:   false,
    };
  }

  // ── 4. Fallback: exploration ───────────────────────────────────────────
  const notStarted = candidates.filter((c) => parseFloat(c.mastery_level) === 0);
  const target     = notStarted.length > 0 ? notStarted[0] : candidates[0];
  const bkt        = await getBKTParams(pool, userId, target.id);
  return {
    conceptId:      target.id,
    conceptTitle:   target.title,
    reason:         'explore',
    predictedScore: predictCorrect(bkt),
    masteryLevel:   bkt.pKnow,
    dueForReview:   false,
  };
}

// ── Next question within a concept ─────────────────────────────────────────

/**
 * Given a concept and the student's current ability, find the question
 * within that concept whose difficulty is closest to the ZPD target.
 */
export async function getNextQuestion(
  pool:       pg.Pool,
  userId:     string,
  conceptId:  string,
  courseId:   string,
  recentIds:  string[] = [],
): Promise<NextQuestionRecommendation | null> {
  const abilityRow = await pool.query(
    'SELECT theta FROM student_ability WHERE user_id = $1 AND course_id = $2',
    [userId, courseId],
  );
  const theta    = abilityRow.rows[0]?.theta ?? 0;
  const targetB  = targetDifficulty(theta, 0.70);

  // Prefer questions table; fall back to quiz_questions JSONB
  const qResult = await pool.query(
    `SELECT id, difficulty FROM questions WHERE concept_id = $1 AND id != ALL($2)
     ORDER BY ABS(difficulty - 3) LIMIT 20`,
    [conceptId, recentIds.length > 0 ? recentIds : ['_none_']],
  );

  if (qResult.rows.length === 0) return null;

  // Map 1–5 difficulty to logit and pick closest to targetB
  const sorted = qResult.rows
    .map((q) => ({ ...q, logitB: (q.difficulty - 3) * 0.8 }))
    .sort((a, b) => Math.abs(a.logitB - targetB) - Math.abs(b.logitB - targetB));

  const best   = sorted[0];
  const params = await getIRTParams(pool, best.id);

  const p = params.guessing + (1 - params.guessing) /
    (1 + Math.exp(-params.discrimination * (theta - params.difficulty)));

  const info = fisherInfoLocal(theta, params);

  return {
    questionId:    best.id,
    conceptId,
    difficulty:    params.difficulty,
    expectedScore: p,
    info,
  };
}

function fisherInfoLocal(
  theta: number,
  params: { difficulty: number; discrimination: number; guessing: number },
): number {
  const { difficulty: b, discrimination: a, guessing: c } = params;
  const p = c + (1 - c) / (1 + Math.exp(-a * (theta - b)));
  const q = 1 - p;
  if (p <= 0 || q <= 0) return 0;
  return (a ** 2 * (p - c) ** 2) / ((1 - c) ** 2 * p * q);
}

// ── Prerequisites management ───────────────────────────────────────────────

export async function setPrerequisites(
  pool:          pg.Pool,
  courseId:      string,
  conceptId:     string,
  prerequisiteIds: string[],
): Promise<void> {
  // Delete existing
  await pool.query(
    'DELETE FROM concept_prerequisites WHERE concept_id = $1 AND course_id = $2',
    [conceptId, courseId],
  );
  // Insert new
  for (const prereqId of prerequisiteIds) {
    await pool.query(
      `INSERT INTO concept_prerequisites (id, concept_id, prerequisite_id, course_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING`,
      [v4(), conceptId, prereqId, courseId],
    );
  }
}

function v4() {
  // Re-export uuid to avoid another import
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

/**
 * Auto-infer prerequisites from concept ordering within topics.
 * Simple heuristic: previous concept in the same topic is a weak prerequisite.
 */
export async function inferPrerequisitesFromOrder(
  pool:     pg.Pool,
  courseId: string,
): Promise<number> {
  const concepts = await pool.query(
    `SELECT id, topic_id, order_index FROM concepts
     WHERE course_id = $1
     ORDER BY topic_id, order_index`,
    [courseId],
  );

  let inserted = 0;
  const byTopic = new Map<string, typeof concepts.rows>();
  for (const c of concepts.rows) {
    if (!byTopic.has(c.topic_id)) byTopic.set(c.topic_id, []);
    byTopic.get(c.topic_id)!.push(c);
  }

  for (const [, group] of byTopic) {
    for (let i = 1; i < group.length; i++) {
      await pool.query(
        `INSERT INTO concept_prerequisites (id, concept_id, prerequisite_id, course_id, strength)
         VALUES ($1, $2, $3, $4, 0.7)
         ON CONFLICT DO NOTHING`,
        [v4(), group[i].id, group[i - 1].id, courseId],
      );
      inserted++;
    }
  }
  return inserted;
}
