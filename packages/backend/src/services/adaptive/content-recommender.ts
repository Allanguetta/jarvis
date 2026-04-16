/**
 * ContentRecommender
 *
 * Generates supplementary content suggestions based on the student's current
 * performance state:
 *
 *  Struggling (mastery < 0.4):
 *    – Simpler prerequisite content
 *    – Video / worked-example hints
 *    – Retrieval practice
 *
 *  Excelling (mastery > 0.85):
 *    – Challenge / extension problems
 *    – Deeper-dive related concepts
 *    – Option to skip ahead
 *
 *  Mid-range (0.4–0.85):
 *    – Peer comparison ("students like you also benefited from…")
 *    – Mixed review
 */

import pg from 'pg';

// ── Types ──────────────────────────────────────────────────────────────────

export type RecommendationCategory =
  | 'review_prerequisites'
  | 'worked_example'
  | 'retrieval_practice'
  | 'challenge'
  | 'deeper_dive'
  | 'skip_ahead'
  | 'peer_path'
  | 'mixed_review';

export interface ContentRecommendation {
  category:    RecommendationCategory;
  title:       string;
  description: string;
  conceptId?:  string;
  conceptTitle?: string;
  actionLabel: string;
  actionType:  'open_concept' | 'start_quiz' | 'open_retrieval' | 'skip_concept';
  urgency:     'high' | 'medium' | 'low';
}

export interface StudentPerformanceSummary {
  conceptId:    string;
  masteryLevel: number;
  timesStudied: number;
  isStruggling: boolean;
  isLeech:      boolean;
}

// ── Core recommender ───────────────────────────────────────────────────────

export async function getContentRecommendations(
  pool:      pg.Pool,
  userId:    string,
  courseId:  string,
  conceptId: string,
  mastery:   number,
): Promise<ContentRecommendation[]> {
  const recommendations: ContentRecommendation[] = [];

  if (mastery < 0.4) {
    // ── Struggling path ─────────────────────────────────────────────────
    const prereqs = await getPrerequisiteConcepts(pool, conceptId, courseId);
    for (const p of prereqs.slice(0, 2)) {
      recommendations.push({
        category:     'review_prerequisites',
        title:        `Review: ${p.title}`,
        description:  'Mastering this prerequisite will help you understand the current topic better.',
        conceptId:    p.id,
        conceptTitle: p.title,
        actionLabel:  'Review now',
        actionType:   'open_concept',
        urgency:      'high',
      });
    }

    recommendations.push({
      category:    'worked_example',
      title:       'See a worked example',
      description: 'Step through a solved example to see how the concept applies in practice.',
      conceptId,
      actionLabel: 'Show example',
      actionType:  'open_concept',
      urgency:     'high',
    });

    recommendations.push({
      category:    'retrieval_practice',
      title:       'Retrieval practice',
      description: 'Write what you remember to strengthen recall and identify gaps.',
      conceptId,
      actionLabel: 'Start recall',
      actionType:  'open_retrieval',
      urgency:     'medium',
    });
  } else if (mastery > 0.85) {
    // ── Excelling path ──────────────────────────────────────────────────
    const related = await getRelatedAdvancedConcepts(pool, conceptId, courseId, userId);
    for (const r of related.slice(0, 2)) {
      recommendations.push({
        category:     'deeper_dive',
        title:        `Deeper dive: ${r.title}`,
        description:  'You\'ve mastered this concept — explore a more advanced related topic.',
        conceptId:    r.id,
        conceptTitle: r.title,
        actionLabel:  'Explore',
        actionType:   'open_concept',
        urgency:      'low',
      });
    }

    const nextUnmastered = await getNextUnmasteredConcept(pool, userId, courseId, conceptId);
    if (nextUnmastered) {
      recommendations.push({
        category:     'skip_ahead',
        title:        `Skip ahead to: ${nextUnmastered.title}`,
        description:  'Your performance suggests you\'re ready for the next challenge.',
        conceptId:    nextUnmastered.id,
        conceptTitle: nextUnmastered.title,
        actionLabel:  'Jump ahead',
        actionType:   'open_concept',
        urgency:      'medium',
      });
    }

    recommendations.push({
      category:    'challenge',
      title:       'Take a challenge quiz',
      description: 'Test your mastery with harder problems on this concept.',
      conceptId,
      actionLabel: 'Challenge me',
      actionType:  'start_quiz',
      urgency:     'medium',
    });
  } else {
    // ── Mid-range path ──────────────────────────────────────────────────
    const peerPaths = await getPeerRecommendations(pool, userId, courseId, mastery);
    for (const pp of peerPaths.slice(0, 2)) {
      recommendations.push({
        category:     'peer_path',
        title:        `Students like you studied: ${pp.title}`,
        description:  'Students at a similar level found this content helpful next.',
        conceptId:    pp.id,
        conceptTitle: pp.title,
        actionLabel:  'Open',
        actionType:   'open_concept',
        urgency:      'medium',
      });
    }

    recommendations.push({
      category:    'mixed_review',
      title:       'Mixed review quiz',
      description: 'Review a mix of concepts you\'ve studied to reinforce your understanding.',
      conceptId,
      actionLabel: 'Start mixed quiz',
      actionType:  'start_quiz',
      urgency:     'low',
    });
  }

  return recommendations;
}

// ── Helper queries ─────────────────────────────────────────────────────────

async function getPrerequisiteConcepts(
  pool:      pg.Pool,
  conceptId: string,
  courseId:  string,
): Promise<Array<{ id: string; title: string }>> {
  const result = await pool.query(
    `SELECT c.id, c.title
     FROM concept_prerequisites cp
     JOIN concepts c ON cp.prerequisite_id = c.id
     WHERE cp.concept_id = $1 AND cp.course_id = $2
     ORDER BY cp.strength DESC
     LIMIT 3`,
    [conceptId, courseId],
  );
  return result.rows;
}

async function getRelatedAdvancedConcepts(
  pool:      pg.Pool,
  conceptId: string,
  courseId:  string,
  userId:    string,
): Promise<Array<{ id: string; title: string }>> {
  // Find concepts that depend on this one (this is an advanced "next step")
  const result = await pool.query(
    `SELECT c.id, c.title,
            COALESCE(cm.mastery_level, 0) as mastery
     FROM concept_prerequisites cp
     JOIN concepts c ON cp.concept_id = c.id
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $3
     WHERE cp.prerequisite_id = $1 AND cp.course_id = $2
       AND COALESCE(cm.mastery_level, 0) < 0.8
     ORDER BY c.order_index
     LIMIT 3`,
    [conceptId, courseId, userId],
  );
  return result.rows;
}

async function getNextUnmasteredConcept(
  pool:            pg.Pool,
  userId:          string,
  courseId:        string,
  currentConceptId: string,
): Promise<{ id: string; title: string } | null> {
  const current = await pool.query(
    'SELECT order_index, topic_id FROM concepts WHERE id = $1',
    [currentConceptId],
  );
  if (!current.rows[0]) return null;

  const result = await pool.query(
    `SELECT c.id, c.title
     FROM concepts c
     LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = $1
     WHERE c.course_id = $2
       AND c.id != $3
       AND c.order_index > $4
       AND COALESCE(cm.mastery_level, 0) < 0.5
     ORDER BY c.order_index
     LIMIT 1`,
    [userId, courseId, currentConceptId, current.rows[0].order_index],
  );
  return result.rows[0] ?? null;
}

async function getPeerRecommendations(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
  mastery:  number,
): Promise<Array<{ id: string; title: string }>> {
  // Find concepts most commonly studied after concepts in the same mastery band
  // by users other than this one (poor man's collaborative filtering)
  const band_low  = Math.max(0, mastery - 0.2);
  const band_high = Math.min(1, mastery + 0.2);

  const result = await pool.query(
    `SELECT c.id, c.title, COUNT(*) as peer_count
     FROM concept_mastery cm
     JOIN concepts c ON cm.concept_id = c.id
     WHERE c.course_id = $1
       AND cm.user_id != $2
       AND cm.mastery_level BETWEEN $3 AND $4
       AND cm.times_studied > 2
     GROUP BY c.id, c.title
     ORDER BY peer_count DESC
     LIMIT 3`,
    [courseId, userId, band_low, band_high],
  );
  return result.rows;
}

// ── Leech detection ────────────────────────────────────────────────────────

export interface LeechReport {
  conceptId:    string;
  conceptTitle: string;
  leechCount:   number;
  suggestions:  string[];
}

export async function getLeeches(
  pool:     pg.Pool,
  userId:   string,
  courseId: string,
): Promise<LeechReport[]> {
  const result = await pool.query(
    `SELECT crs.concept_id, c.title, crs.leech_count
     FROM concept_review_schedule crs
     JOIN concepts c ON crs.concept_id = c.id
     WHERE crs.user_id = $1 AND c.course_id = $2 AND crs.is_leech = TRUE
     ORDER BY crs.leech_count DESC`,
    [userId, courseId],
  );

  return result.rows.map((row) => ({
    conceptId:    row.concept_id,
    conceptTitle: row.title,
    leechCount:   row.leech_count,
    suggestions: [
      'Try a different study approach (e.g. write it in your own words)',
      'Review the prerequisite concepts first',
      'Use a worked example or diagram to build intuition',
      'Space out your reviews further to reduce interference',
    ],
  }));
}
