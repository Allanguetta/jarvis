import pg from 'pg';
import { v4 as uuid } from 'uuid';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, STUDY_BUDDY_SYSTEM_PROMPT } from '@jarvis/shared';
import { env } from '../config/env.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export interface GeneratedExercise {
  id: string;
  type: string;
  title: string;
  instructions: string;
  config: any;
  hints: Array<{ level: number; text: string }>;
  multiAttempt: { maxAttempts: number; hintSchedule: number[]; penaltyPerAttempt: number };
  metadata: { difficulty: number; estimatedMinutes: number; topics: string[]; prerequisites: string[] };
}

export async function generateExercisesForConcept(
  pool: pg.Pool,
  conceptId: string,
  userId: string,
): Promise<GeneratedExercise[]> {
  // Check cache
  const cached = await pool.query(
    'SELECT exercises FROM concept_exercises WHERE concept_id = $1 AND user_id = $2',
    [conceptId, userId]
  );
  if (cached.rows.length > 0) {
    const exercises = typeof cached.rows[0].exercises === 'string'
      ? JSON.parse(cached.rows[0].exercises)
      : cached.rows[0].exercises;
    return exercises;
  }

  // Fetch concept
  const result = await pool.query(
    `SELECT c.*, t.title as topic_title FROM concepts c JOIN topics t ON c.topic_id = t.id WHERE c.id = $1`,
    [conceptId]
  );
  if (result.rows.length === 0) throw new Error('Concept not found');
  const concept = result.rows[0];

  const keyPoints = typeof concept.key_points === 'string'
    ? JSON.parse(concept.key_points) : (concept.key_points || []);

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 3000,
    system: STUDY_BUDDY_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Generate 3-4 interactive exercises for this lesson. Return valid JSON only — no markdown fences.

Concept: ${concept.title}
Topic: ${concept.topic_title}
Explanation: ${concept.explanation?.slice(0, 1500) || ''}
Key Points: ${JSON.stringify(keyPoints)}
Difficulty: ${concept.difficulty || 2}/5

You MUST only use these exercise types:
1. "multiple-choice" — config: { options: [{id, text}], correctOptionIds: [string], allowMultiple: boolean, shuffleOptions: true }
2. "fill-in-blank" — config: { template: "The {{blank}} is...", blanks: [{id, acceptedAnswers: ["answer1","answer2"], caseSensitive: false}] }
3. "drag-and-drop" — config: { mode: "categorize"|"sequence"|"match", items: [{id, text}], zones: [{id, label, correctItemIds: []}] }

Return this JSON shape:
{
  "exercises": [
    {
      "type": "multiple-choice",
      "title": "Short title",
      "instructions": "Clear instruction for the student",
      "config": { ... type-specific config ... },
      "hints": [
        {"level": 0, "text": "A gentle nudge"},
        {"level": 1, "text": "More specific hint"}
      ],
      "difficulty": 1-5,
      "estimatedMinutes": 1-3
    }
  ]
}

Rules:
- Generate a MIX of types (don't use only multiple-choice)
- Each exercise tests a different aspect of the concept
- Fill-in-blank: use {{blank_id}} placeholders in template, match blank ids
- Drag-and-drop categorize: items sorted into labeled zones
- Drag-and-drop sequence: items placed in correct order (zones = positions)
- Keep instructions concise and clear
- Hints should genuinely help without giving away the answer`
    }],
  });

  const text = response.content.find(b => b.type === 'text')?.text ?? '{}';
  const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return [];
  }

  const exercises: GeneratedExercise[] = (parsed.exercises || []).map((ex: any) => ({
    id: uuid(),
    type: ex.type,
    title: ex.title,
    instructions: ex.instructions,
    config: ex.config,
    hints: (ex.hints || []).map((h: any, i: number) => ({ level: Math.min(i, 2), text: h.text || h })),
    multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
    metadata: {
      difficulty: ex.difficulty || concept.difficulty || 2,
      estimatedMinutes: ex.estimatedMinutes || 2,
      topics: [concept.title, concept.topic_title].filter(Boolean),
      prerequisites: [],
    },
  }));

  // Cache
  await pool.query(
    `INSERT INTO concept_exercises (id, concept_id, user_id, course_id, exercises)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, concept_id) DO UPDATE SET exercises = $5, updated_at = NOW()`,
    [uuid(), conceptId, userId, concept.course_id, JSON.stringify(exercises)]
  );

  return exercises;
}

export async function getExercisesForTopic(
  pool: pg.Pool,
  topicId: string,
  userId: string,
): Promise<{ conceptId: string; conceptTitle: string; exercises: GeneratedExercise[] }[]> {
  const concepts = await pool.query(
    `SELECT c.id, c.title FROM concepts c WHERE c.topic_id = $1 ORDER BY c.order_index`,
    [topicId]
  );

  const results: { conceptId: string; conceptTitle: string; exercises: GeneratedExercise[] }[] = [];

  for (const concept of concepts.rows) {
    try {
      const exercises = await generateExercisesForConcept(pool, concept.id, userId);
      results.push({ conceptId: concept.id, conceptTitle: concept.title, exercises });
    } catch {
      // Skip concepts that fail to generate
    }
  }

  return results;
}
