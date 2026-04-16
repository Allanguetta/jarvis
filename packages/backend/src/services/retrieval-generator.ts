import pg from 'pg';
import { v4 as uuid } from 'uuid';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, STUDY_BUDDY_SYSTEM_PROMPT } from '@jarvis/shared';
import type { RetrievalPromptSet } from '@jarvis/shared';
import { env } from '../config/env.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export async function generateRetrievalPrompts(
  pool: pg.Pool,
  topicId: string,
  courseId: string,
  userId: string,
): Promise<RetrievalPromptSet> {
  // Check cache
  const cached = await pool.query(
    'SELECT * FROM retrieval_prompt_sets WHERE user_id = $1 AND topic_id = $2',
    [userId, topicId]
  );
  if (cached.rows.length > 0) {
    return {
      id: cached.rows[0].id,
      topic_id: cached.rows[0].topic_id,
      course_id: cached.rows[0].course_id,
      prompts: cached.rows[0].prompts,
      created_at: cached.rows[0].created_at,
    };
  }

  // Fetch all concepts for this topic
  const conceptsResult = await pool.query(
    `SELECT id, title, explanation, key_points FROM concepts WHERE topic_id = $1 ORDER BY order_index`,
    [topicId]
  );

  if (conceptsResult.rows.length === 0) {
    throw new Error('No concepts found for this topic');
  }

  const concepts = conceptsResult.rows.map((c) => ({
    id: c.id,
    title: c.title,
    explanation: (c.explanation || '').slice(0, 500),
    key_points: typeof c.key_points === 'string' ? JSON.parse(c.key_points) : (c.key_points || []),
  }));

  // Get topic title
  const topicResult = await pool.query('SELECT title FROM topics WHERE id = $1', [topicId]);
  const topicTitle = topicResult.rows[0]?.title || 'Unknown Topic';

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 1500,
    system: STUDY_BUDDY_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Generate retrieval practice prompts for a student who has completed lessons on this topic. Return valid JSON only — no markdown fences.

Topic: ${topicTitle}

Lessons covered:
${concepts.map((c) => `- "${c.title}": Key points: ${JSON.stringify(c.key_points).slice(0, 300)}`).join('\n')}

Generate 3-5 broad topic headings that the student must recall from memory. Each heading should:
- Cover 1-3 of the lessons above
- Be broad enough that the student needs to recall multiple facts
- Include a short 1-sentence description/hint (not the answer, just context)

Return this exact JSON shape:
{
  "prompts": [
    {
      "heading": "Topic heading here",
      "description": "Brief context hint — not the answer",
      "concept_ids": ["id1", "id2"]
    }
  ]
}`,
    }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  let parsed: { prompts: Array<{ heading: string; description: string; concept_ids: string[] }> };
  try {
    const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Failed to parse retrieval prompts from AI response');
  }

  const promptSetId = uuid();
  const prompts = parsed.prompts.map((p) => ({
    id: uuid(),
    heading: p.heading,
    description: p.description,
    concept_ids: p.concept_ids || [],
  }));

  await pool.query(
    `INSERT INTO retrieval_prompt_sets (id, topic_id, course_id, user_id, prompts)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, topic_id) DO UPDATE SET prompts = $5, created_at = NOW()`,
    [promptSetId, topicId, courseId, userId, JSON.stringify(prompts)]
  );

  return {
    id: promptSetId,
    topic_id: topicId,
    course_id: courseId,
    prompts,
    created_at: new Date().toISOString(),
  };
}
