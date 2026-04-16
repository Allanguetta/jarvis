import pg from 'pg';
import { v4 as uuid } from 'uuid';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, STUDY_BUDDY_SYSTEM_PROMPT } from '@jarvis/shared';
import { env } from '../config/env.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export async function generateQuestionsForConcept(
  pool: pg.Pool,
  conceptId: string,
  topicId: string,
  courseId: string,
  userId: string,
  conceptTitle: string,
  conceptExplanation: string,
  keyPoints: string[],
): Promise<void> {
  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4096,
    system: STUDY_BUDDY_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Generate 5 quiz questions for this concept. Use ONLY multiple_choice and true_false types. Return JSON only, no markdown.

Concept: ${conceptTitle}
Explanation: ${conceptExplanation}
Key Points: ${keyPoints.join(', ')}

Return this exact JSON:
{
  "questions": [
    {
      "type": "multiple_choice",
      "question": "Question text?",
      "options": ["First option", "Second option", "Third option", "Fourth option"],
      "correct_answer": "First option",
      "explanation": "Why this is correct",
      "difficulty": 2
    },
    {
      "type": "true_false",
      "question": "Statement to evaluate",
      "options": ["True", "False"],
      "correct_answer": "True",
      "explanation": "Why",
      "difficulty": 1
    }
  ]
}

IMPORTANT RULES:
- correct_answer MUST be the EXACT full text of one of the options (not a letter like "A")
- Options should NOT have letter prefixes (no "A) ", "B) " etc.)
- Use 3-4 multiple_choice questions and 1-2 true_false questions
- Test understanding, not just memorization
- Make wrong options plausible`
    }],
  });

  const text = response.content.find(b => b.type === 'text')?.text ?? '';
  const parsed = JSON.parse(text.replace(/```json?\n?/g, '').replace(/```/g, '').trim());

  for (const q of parsed.questions) {
    // Clean up options - strip letter prefixes if Claude added them
    const cleanOptions = (q.options || []).map((o: string) => o.replace(/^[A-D]\)\s*/, ''));
    // Clean up correct_answer too
    let correctAnswer = q.correct_answer?.replace(/^[A-D]\)\s*/, '') || '';

    // If correct_answer is just a letter, map it to the option
    if (/^[A-D]$/i.test(correctAnswer) && cleanOptions.length > 0) {
      const idx = correctAnswer.toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < cleanOptions.length) {
        correctAnswer = cleanOptions[idx];
      }
    }

    await pool.query(
      `INSERT INTO questions (id, concept_id, topic_id, course_id, user_id, question_type, question_text, options, correct_answer, explanation, difficulty)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [uuid(), conceptId, topicId, courseId, userId, q.type || 'multiple_choice', q.question,
       JSON.stringify(cleanOptions), correctAnswer, q.explanation, q.difficulty || 1]
    );
  }
}

export async function generateQuestionsForTopic(
  pool: pg.Pool,
  topicId: string,
  courseId: string,
  userId: string,
): Promise<void> {
  const concepts = await pool.query(
    'SELECT id, title, explanation, key_points FROM concepts WHERE topic_id = $1 ORDER BY order_index',
    [topicId]
  );

  for (const concept of concepts.rows) {
    const existing = await pool.query(
      'SELECT COUNT(*) as count FROM questions WHERE concept_id = $1',
      [concept.id]
    );
    if (parseInt(existing.rows[0].count) > 0) continue;

    await generateQuestionsForConcept(
      pool, concept.id, topicId, courseId, userId,
      concept.title, concept.explanation, concept.key_points || []
    );
  }
}
