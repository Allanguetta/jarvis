import pg from 'pg';
import { v4 as uuid } from 'uuid';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, STUDY_BUDDY_SYSTEM_PROMPT } from '@jarvis/shared';
import type { MagicNote, MagicNoteDefinition, MagicNoteFormula, MagicNoteConnection } from '@jarvis/shared';
import { env } from '../config/env.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

interface GeneratedNoteData {
  summary: string;
  key_points: string[];
  definitions: MagicNoteDefinition[];
  formulas: MagicNoteFormula[];
  cheat_sheet: string;
  connections: MagicNoteConnection[];
}

async function callClaude(conceptTitle: string, explanation: string, keyPoints: string[], contentBlocks: any): Promise<GeneratedNoteData> {
  // Build content context from blocks if available
  let contentContext = '';
  if (contentBlocks && Array.isArray(contentBlocks)) {
    contentContext = contentBlocks
      .filter((b: any) => b.type === 'text' || b.type === 'key_term' || b.type === 'callout')
      .map((b: any) => {
        if (b.type === 'text') return b.markdown || '';
        if (b.type === 'key_term') return `**${b.term}**: ${b.definition}`;
        if (b.type === 'callout') return `[${b.variant?.toUpperCase() || 'NOTE'}] ${b.title || ''}: ${b.body}`;
        return '';
      })
      .join('\n\n')
      .slice(0, 3000);
  }

  const prompt = `Generate a structured Magic Note (study summary) for this lesson. Return valid JSON only — no markdown fences, no extra text.

Concept: ${conceptTitle}
Explanation: ${explanation.slice(0, 2000)}
Key Points: ${JSON.stringify(keyPoints)}
${contentContext ? `Additional Content:\n${contentContext}` : ''}

Return this exact JSON shape:
{
  "summary": "2-3 sentence summary of what this concept is about and why it matters",
  "key_points": ["point 1", "point 2", "point 3", "point 4", "point 5"],
  "definitions": [
    { "term": "term name", "definition": "clear, concise definition" }
  ],
  "formulas": [
    { "name": "formula name", "formula": "the actual formula or equation", "description": "what it calculates" }
  ],
  "cheat_sheet": "## Cheat Sheet\\n\\n**Core idea**: ...\\n\\n**Remember**:\\n- bullet 1\\n- bullet 2\\n\\n**Common mistakes**:\\n- mistake to avoid"
}

Rules:
- key_points: 4-6 most important takeaways, each a single sentence
- definitions: only include if there are real technical terms/concepts worth defining (0-6 items)
- formulas: only include if the topic has actual math/formulas/equations (0-4 items); leave empty array [] if none
- cheat_sheet: markdown formatted quick-reference, 100-200 words
- All arrays can be empty [] if not applicable`;

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 1500,
    system: STUDY_BUDDY_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content.find(b => b.type === 'text')?.text ?? '{}';
  const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned) as GeneratedNoteData;
  } catch {
    return { summary: 'Summary not available', key_points: [], definitions: [], formulas: [], cheat_sheet: '', connections: [] };
  }
}

async function findRelatedConcepts(pool: pg.Pool, userId: string, courseId: string, conceptId: string): Promise<MagicNoteConnection[]> {
  // Find other completed concepts in the same course that the user has studied
  const result = await pool.query(
    `SELECT c.id, c.title,
       lp.status
     FROM concepts c
     JOIN lesson_progress lp ON lp.concept_id = c.id AND lp.user_id = $1
     WHERE c.course_id = $2 AND c.id != $3 AND lp.status = 'completed'
     ORDER BY lp.completed_at DESC NULLS LAST
     LIMIT 5`,
    [userId, courseId, conceptId]
  );

  return result.rows.map((row) => ({
    concept_id: row.id,
    concept_title: row.title,
    relationship: 'related concept in same course',
  }));
}

export async function generateMagicNote(
  pool: pg.Pool,
  userId: string,
  conceptId: string,
): Promise<MagicNote> {
  // Check if note already exists
  const existing = await pool.query(
    'SELECT * FROM magic_notes WHERE user_id = $1 AND concept_id = $2',
    [userId, conceptId]
  );
  if (existing.rows.length > 0) {
    return enrichNote(pool, existing.rows[0]);
  }

  // Fetch concept data
  const conceptResult = await pool.query(
    `SELECT c.*, t.title as topic_title, co.title as course_title
     FROM concepts c
     JOIN topics t ON c.topic_id = t.id
     JOIN courses co ON c.course_id = co.id
     WHERE c.id = $1`,
    [conceptId]
  );
  if (conceptResult.rows.length === 0) throw new Error('Concept not found');
  const concept = conceptResult.rows[0];

  const keyPoints = typeof concept.key_points === 'string'
    ? JSON.parse(concept.key_points)
    : (concept.key_points || []);
  const contentBlocks = concept.content_blocks
    ? (typeof concept.content_blocks === 'string' ? JSON.parse(concept.content_blocks) : concept.content_blocks)
    : null;

  // Generate via Claude
  const generated = await callClaude(concept.title, concept.explanation, keyPoints, contentBlocks);

  // Find connections to previously studied concepts
  const connections = await findRelatedConcepts(pool, userId, concept.course_id, conceptId);
  // Merge any connections Claude found with real concept connections
  const allConnections: MagicNoteConnection[] = connections;

  const noteId = uuid();
  await pool.query(
    `INSERT INTO magic_notes (id, user_id, concept_id, course_id, title, summary, key_points, definitions, formulas, connections, cheat_sheet)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      noteId,
      userId,
      conceptId,
      concept.course_id,
      concept.title,
      generated.summary,
      JSON.stringify(generated.key_points || []),
      JSON.stringify(generated.definitions || []),
      JSON.stringify(generated.formulas || []),
      JSON.stringify(allConnections),
      generated.cheat_sheet || '',
    ]
  );

  const note = await pool.query('SELECT * FROM magic_notes WHERE id = $1', [noteId]);
  return enrichNote(pool, note.rows[0]);
}

export async function getMagicNote(pool: pg.Pool, userId: string, conceptId: string): Promise<MagicNote | null> {
  const result = await pool.query(
    'SELECT * FROM magic_notes WHERE user_id = $1 AND concept_id = $2',
    [userId, conceptId]
  );
  if (result.rows.length === 0) return null;
  return enrichNote(pool, result.rows[0]);
}

export async function getUserNotes(pool: pg.Pool, userId: string, courseId?: string): Promise<MagicNote[]> {
  let query = `
    SELECT n.*, c.title as concept_title, co.title as course_title, t.title as topic_title
    FROM magic_notes n
    JOIN concepts c ON n.concept_id = c.id
    JOIN courses co ON n.course_id = co.id
    JOIN topics t ON c.topic_id = t.id
    WHERE n.user_id = $1
  `;
  const params: any[] = [userId];
  if (courseId) {
    query += ' AND n.course_id = $2';
    params.push(courseId);
  }
  query += ' ORDER BY n.generated_at DESC';

  const result = await pool.query(query, params);
  return result.rows.map(parseNoteRow);
}

export async function updateMagicNote(
  pool: pg.Pool,
  noteId: string,
  userId: string,
  updates: { annotations?: string; review_flagged?: boolean }
): Promise<MagicNote | null> {
  const parts: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (updates.annotations !== undefined) {
    parts.push(`annotations = $${idx++}`);
    values.push(updates.annotations);
  }
  if (updates.review_flagged !== undefined) {
    parts.push(`review_flagged = $${idx++}`);
    values.push(updates.review_flagged);
  }
  if (parts.length === 0) return null;

  parts.push(`updated_at = NOW()`);
  values.push(noteId, userId);

  const result = await pool.query(
    `UPDATE magic_notes SET ${parts.join(', ')} WHERE id = $${idx++} AND user_id = $${idx} RETURNING *`,
    values
  );
  if (result.rows.length === 0) return null;
  return enrichNote(pool, result.rows[0]);
}

export async function searchNotes(pool: pg.Pool, userId: string, query: string): Promise<MagicNote[]> {
  const result = await pool.query(
    `SELECT n.*, c.title as concept_title, co.title as course_title, t.title as topic_title
     FROM magic_notes n
     JOIN concepts c ON n.concept_id = c.id
     JOIN courses co ON n.course_id = co.id
     JOIN topics t ON c.topic_id = t.id
     WHERE n.user_id = $1
       AND (
         n.title ILIKE $2
         OR n.summary ILIKE $2
         OR n.cheat_sheet ILIKE $2
         OR n.annotations ILIKE $2
         OR c.title ILIKE $2
       )
     ORDER BY n.generated_at DESC
     LIMIT 20`,
    [userId, `%${query}%`]
  );
  return result.rows.map(parseNoteRow);
}

export async function flagNotesForSpacedReview(pool: pg.Pool, userId: string): Promise<void> {
  // Flag notes where a related retrieval session is due for practice
  await pool.query(
    `UPDATE magic_notes n
     SET review_flagged = TRUE, updated_at = NOW()
     WHERE n.user_id = $1
       AND n.review_flagged = FALSE
       AND EXISTS (
         SELECT 1 FROM retrieval_sessions rs
         WHERE rs.topic_id = n.topic_id
           AND rs.user_id = n.user_id
           AND rs.next_practice_date <= NOW()
       )`,
    [userId]
  );
}

// ─── helpers ────────────────────────────────────────────────────────────────

function safeParseJSON(val: unknown, fallback: any[] = []): any {
  if (typeof val !== 'string') return val ?? fallback;
  try { return JSON.parse(val); } catch { return fallback; }
}

function parseNoteRow(row: any): MagicNote {
  return {
    ...row,
    key_points: safeParseJSON(row.key_points, []),
    definitions: safeParseJSON(row.definitions, []),
    formulas: safeParseJSON(row.formulas, []),
    connections: safeParseJSON(row.connections, []),
  };
}

async function enrichNote(pool: pg.Pool, row: any): Promise<MagicNote> {
  if (row.concept_title && row.course_title) return parseNoteRow(row);

  const result = await pool.query(
    `SELECT c.title as concept_title, co.title as course_title, t.title as topic_title
     FROM concepts c
     JOIN courses co ON c.course_id = co.id
     JOIN topics t ON c.topic_id = t.id
     WHERE c.id = $1`,
    [row.concept_id]
  );
  return parseNoteRow({ ...row, ...(result.rows[0] || {}) });
}
