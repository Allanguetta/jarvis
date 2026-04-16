import pg from 'pg';
import { v4 as uuid } from 'uuid';
import { FastifyInstance } from 'fastify';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL } from '@jarvis/shared';
import { env } from '../config/env.js';
import { generateEmbedding, toPgVector } from './embeddings.js';
import { scrapeUrl } from './firecrawl.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

function safeParseJSON(text: string): any {
  let cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  try { return JSON.parse(cleaned); } catch {}
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try { return JSON.parse(cleaned.slice(start, end + 1)); } catch {}
    try { return JSON.parse(cleaned.slice(start, end + 1).replace(/,\s*([}\]])/g, '$1')); } catch {}
  }
  throw new Error('Failed to parse curriculum JSON from Claude response');
}

const STUDYFORGE_SYSTEM = `You are StudyForge, an expert curriculum designer creating interactive, bite-sized courses.

You generate structured JSON courses with rich content blocks. Each lesson should feel like an interactive article — not a wall of text.

Content block types you MUST use:
- "text": { "type": "text", "label": "CONCEPT" or "OVERVIEW" or null, "markdown": "..." } — Main explanatory text, use markdown bold/italic
- "key_term": { "type": "key_term", "term": "...", "definition": "...", "example": "..." } — Important vocabulary
- "comparison": { "type": "comparison", "title": "...", "items": [{"label": "...", "points": ["...", "..."]}] } — Side-by-side comparisons
- "callout": { "type": "callout", "variant": "info|warning|tip|example", "title": "...", "body": "..." } — Highlighted insights
- "diagram": { "type": "diagram", "nodes": [{"id":"n1","label":"...","description":"...","type":"concept|example|detail|process"}], "edges": [{"source":"n1","target":"n2","label":"..."}] } — Visual relationships
- "terminal": { "type": "terminal", "language": "python", "code": "...", "output": "..." } — Code examples

Rules:
- Each lesson should have 5-8 content blocks
- ALWAYS include at least 1 key_term, 1 comparison or diagram, and 1 callout per lesson
- Mix block types for engagement — never use 3 text blocks in a row
- Include 2-3 quiz questions per lesson (multiple_choice or true_false)
- Quiz correct_index is 0-based index into options array
- Explanations should be clear, use analogies, real-world examples
- Output valid JSON only, no markdown fences`;

export async function generateFromTopic(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  courseId: string,
  topicQuery: string,
): Promise<void> {
  // Web research
  let webContext = '';
  try {
    const result = await scrapeUrl(fastify, `https://en.wikipedia.org/wiki/${encodeURIComponent(topicQuery)}`);
    if (result.success && result.markdown) {
      webContext = `\n\nWeb research:\n${result.markdown.slice(0, 8000)}`;
    }
  } catch {}

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 8192,
    system: STUDYFORGE_SYSTEM,
    messages: [{
      role: 'user',
      content: `Create a comprehensive StudyForge course for: "${topicQuery}"
${webContext}

Return JSON only:
{
  "title": "Course Title",
  "description": "One-line course description",
  "sections": [
    {
      "title": "Section Title",
      "description": "Section overview",
      "lessons": [
        {
          "title": "Lesson Title",
          "estimated_minutes": 5,
          "content_blocks": [
            { "type": "text", "label": "OVERVIEW", "markdown": "Introduction to this concept..." },
            { "type": "key_term", "term": "Term", "definition": "What it means", "example": "Example usage" },
            { "type": "comparison", "title": "X vs Y", "items": [{"label":"X","points":["Pro 1","Pro 2"]},{"label":"Y","points":["Pro 1","Pro 2"]}] },
            { "type": "callout", "variant": "tip", "title": "Pro Tip", "body": "Useful insight..." },
            { "type": "diagram", "nodes": [{"id":"n1","label":"Core","description":"Main idea","type":"concept"}], "edges": [] }
          ],
          "quiz_questions": [
            { "type": "multiple_choice", "question": "What is...?", "options": ["A","B","C","D"], "correct_index": 0, "explanation": "Because..." },
            { "type": "true_false", "question": "Statement", "options": ["True","False"], "correct_index": 0, "explanation": "Because..." }
          ]
        }
      ]
    }
  ]
}

Create 3-6 sections with 2-4 lessons each. Build from foundations to advanced. Make it genuinely educational.`
    }],
  });

  const text = response.content.find(b => b.type === 'text')?.text ?? '';
  const parsed = safeParseJSON(text);

  if (parsed.title) {
    await pool.query(
      'UPDATE courses SET title = $1, description = $2 WHERE id = $3',
      [parsed.title, parsed.description || null, courseId]
    );
  }

  await insertCurriculum(pool, fastify, userId, courseId, parsed.sections || parsed.topics || []);
}

export async function generateFromMaterial(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  courseId: string,
  materialText: string,
): Promise<void> {
  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 8192,
    system: STUDYFORGE_SYSTEM,
    messages: [{
      role: 'user',
      content: `Create a StudyForge course from this source material. Break it into bite-sized, Duolingo-style lessons that are easy to consume one at a time.

Material:
${materialText.slice(0, 25000)}

Return JSON with the same structure as a topic-based course:
{
  "title": "Course Title",
  "description": "Description",
  "sections": [
    {
      "title": "Section Title",
      "description": "Overview",
      "lessons": [
        {
          "title": "Lesson Title",
          "estimated_minutes": 5,
          "content_blocks": [...],
          "quiz_questions": [...]
        }
      ]
    }
  ]
}

Rules:
- Extract the key concepts from the material
- Each lesson = one digestible concept (5 min read max)
- Use the material's own examples and terminology
- 5-8 content blocks per lesson with mixed types
- 2-3 quiz questions per lesson
- Order from foundational to advanced`
    }],
  });

  const text = response.content.find(b => b.type === 'text')?.text ?? '';
  const parsed = safeParseJSON(text);

  if (parsed.title) {
    await pool.query(
      'UPDATE courses SET title = $1, description = $2 WHERE id = $3',
      [parsed.title, parsed.description || null, courseId]
    );
  }

  await insertCurriculum(pool, fastify, userId, courseId, parsed.sections || parsed.topics || []);
}

interface GeneratedSection {
  title: string;
  description?: string;
  lessons?: GeneratedLesson[];
  concepts?: GeneratedLesson[]; // backward compat
}

interface GeneratedLesson {
  title: string;
  estimated_minutes?: number;
  content_blocks?: any[];
  quiz_questions?: any[];
  explanation?: string; // backward compat
  key_points?: string[]; // backward compat
  difficulty?: number;
}

async function insertCurriculum(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  courseId: string,
  sections: GeneratedSection[],
): Promise<void> {
  let totalConcepts = 0;

  for (let si = 0; si < sections.length; si++) {
    const section = sections[si];
    const topicId = uuid();
    const lessons = section.lessons || section.concepts || [];

    await pool.query(
      `INSERT INTO topics (id, course_id, user_id, title, description, order_index, status, total_concepts)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [topicId, courseId, userId, section.title, section.description || null, si, si === 0 ? 'available' : 'locked', lessons.length]
    );

    for (let li = 0; li < lessons.length; li++) {
      const lesson = lessons[li];
      const conceptId = uuid();
      totalConcepts++;

      // Build explanation from content blocks for backward compat / embedding
      let explanation = lesson.explanation || '';
      if (!explanation && lesson.content_blocks) {
        explanation = lesson.content_blocks
          .filter((b: any) => b.type === 'text')
          .map((b: any) => b.markdown)
          .join('\n\n');
      }

      const embeddingText = `${lesson.title}: ${explanation.slice(0, 500)}`;
      const embedding = await generateEmbedding(embeddingText, fastify);

      await pool.query(
        `INSERT INTO concepts (id, topic_id, course_id, user_id, title, explanation, key_points, order_index, difficulty, embedding, content_blocks, quiz_questions, estimated_minutes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          conceptId, topicId, courseId, userId,
          lesson.title,
          explanation,
          JSON.stringify(lesson.key_points || []),
          li,
          lesson.difficulty || 1,
          embedding ? toPgVector(embedding) : null,
          lesson.content_blocks ? JSON.stringify(lesson.content_blocks) : null,
          lesson.quiz_questions ? JSON.stringify(lesson.quiz_questions) : null,
          lesson.estimated_minutes || 5,
        ]
      );
    }
  }

  await pool.query(
    'UPDATE courses SET total_concepts = $1, status = $2, updated_at = NOW() WHERE id = $3',
    [totalConcepts, 'active', courseId]
  );
}
