import pg from 'pg';
import { v4 as uuid } from 'uuid';
import { FastifyInstance } from 'fastify';
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { generateEmbedding, generateEmbeddings, toPgVector } from './embeddings.js';
import {
  extractChapters,
  mergeMultiSourceChapters,
  getDocumentTexts,
  type ExtractedChapter,
} from './document-chapters.js';

type ProgressCallback = (step: string, detail: string) => void;

export interface CourseAgentConfig {
  pool: pg.Pool;
  fastify: FastifyInstance;
  userId: string;
  courseId: string;
  topic: string;
  level: string;
  goals: string;
  documentIds?: string[];
}

/**
 * Run the full course generation pipeline:
 * 1. Extract chapters from all uploaded documents
 * 2. Merge multi-source chapters
 * 3. For each chapter, run an agent to generate lessons
 * 4. Web-research supplements for gaps
 * 5. Finalize course structure
 */
export async function runCourseAgent(
  config: CourseAgentConfig,
  onProgress?: ProgressCallback,
): Promise<void> {
  const { pool, fastify, userId, courseId, topic, level, goals, documentIds } = config;

  let chapters: ExtractedChapter[] = [];
  let hasDocuments = false;

  // ==================== Phase 1: Extract & merge document chapters ====================

  if (documentIds && documentIds.length > 0) {
    onProgress?.('extracting', 'Extracting chapters from your documents...');
    const docTexts = await getDocumentTexts(pool, documentIds);

    if (docTexts.length > 0) {
      hasDocuments = true;
      const sources = docTexts.map((d) => ({
        filename: d.filename,
        chapters: extractChapters(d.text),
      }));

      chapters = mergeMultiSourceChapters(sources);
      onProgress?.('extracted', `Found ${chapters.length} chapters from ${docTexts.length} document(s)`);
    }
  }

  // ==================== Phase 2: Generate course — chapter by chapter or from topic ====================

  if (chapters.length > 0) {
    // DOCUMENT-BASED: process each chapter through the agent
    await generateFromChapters(config, chapters, onProgress);
  } else {
    // TOPIC-BASED: single agent call with web research
    await generateFromTopic(config, onProgress);
  }

  // ==================== Phase 3: Ensure first section is unlocked ====================

  await pool.query(
    `UPDATE topics SET status = 'available' WHERE course_id = $1 AND order_index = (
       SELECT MIN(order_index) FROM topics WHERE course_id = $1
     ) AND status = 'locked'`,
    [courseId],
  );

  onProgress?.('complete', 'Course generation complete');
}

// ==================== Chapter-by-chapter generation ====================

async function generateFromChapters(
  config: CourseAgentConfig,
  chapters: ExtractedChapter[],
  onProgress?: ProgressCallback,
): Promise<void> {
  const { pool, fastify, userId, courseId, topic, level, goals } = config;

  let totalLessons = 0;

  // Update course title
  await pool.query(
    `UPDATE courses SET title = $1, description = $2 WHERE id = $3`,
    [topic || 'Course from Documents', `${chapters.length} chapters, ${level} level`, courseId],
  );

  for (let ci = 0; ci < chapters.length; ci++) {
    const chapter = chapters[ci];
    onProgress?.('chapter', `Processing chapter ${ci + 1}/${chapters.length}: ${chapter.title}`);

    // Create section for this chapter
    const sectionId = uuid();
    await pool.query(
      `INSERT INTO topics (id, course_id, user_id, title, description, order_index, status, total_concepts)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0)`,
      [sectionId, courseId, userId, chapter.title, `Chapter ${ci + 1}`, ci, ci === 0 ? 'available' : 'locked'],
    );

    // Run agent for this chapter
    const lessonsCreated = await generateChapterLessons(
      pool, fastify, userId, courseId, sectionId,
      chapter, level, goals, ci, onProgress,
    );

    // Update section lesson count
    await pool.query(
      `UPDATE topics SET total_concepts = $1 WHERE id = $2`,
      [lessonsCreated, sectionId],
    );

    totalLessons += lessonsCreated;
  }

  // Mark course active
  await pool.query(
    `UPDATE courses SET total_concepts = $1, status = 'active', updated_at = NOW() WHERE id = $2`,
    [totalLessons, courseId],
  );
}

async function generateChapterLessons(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  courseId: string,
  sectionId: string,
  chapter: ExtractedChapter,
  level: string,
  goals: string,
  chapterIndex: number,
  onProgress?: ProgressCallback,
): Promise<number> {
  let lessonCount = 0;

  const saveLessonTool = tool(
    'save_lesson',
    `Save a lesson. content_blocks is a JSON string array. quiz_questions is a JSON string array.

Content block types: text, key_term, comparison, callout, terminal, knowledge_graph.
Example: [{"type":"text","label":"OVERVIEW","markdown":"..."},{"type":"key_term","term":"X","definition":"...","example":"..."},{"type":"knowledge_graph","title":"How X relates","layout":"hierarchy","nodes":[{"id":"n1","label":"X","type":"concept","description":"..."}],"edges":[{"source":"n1","target":"n2","label":"relates to"}]}]

Quiz format: [{"type":"multiple_choice","question":"...","options":["A","B","C","D"],"correct_index":0,"explanation":"..."}]

Rules: 4-6 content blocks per lesson — keep it focused and scannable, not dense. Include 1 key_term, 1 callout. Add 1 visual block (illustration, mermaid, or diagram) when it helps understanding. 2-3 quiz questions. Prefer whitespace and clarity over packing in more blocks.`,
    {
      title: z.string().describe('Lesson title'),
      order_index: z.number().int().describe('Lesson order (0-based)'),
      estimated_minutes: z.number().int().default(5),
      content_blocks: z.string().describe('JSON string of content blocks array'),
      quiz_questions: z.string().describe('JSON string of quiz questions array'),
    },
    async (args) => {
      const conceptId = uuid();
      let contentBlocks: any[], quizQuestions: any[];
      try { contentBlocks = JSON.parse(args.content_blocks); } catch {
        return { content: [{ type: 'text' as const, text: 'Error: content_blocks is not valid JSON' }], isError: true };
      }
      try { quizQuestions = JSON.parse(args.quiz_questions); } catch {
        return { content: [{ type: 'text' as const, text: 'Error: quiz_questions is not valid JSON' }], isError: true };
      }

      const explanation = contentBlocks
        .filter((b: any) => b.type === 'text')
        .map((b: any) => b.markdown || '').join('\n\n');
      const embedding = await generateEmbedding(`${args.title}: ${explanation.slice(0, 500)}`, fastify);

      await pool.query(
        `INSERT INTO concepts (id, topic_id, course_id, user_id, title, explanation, key_points, order_index, difficulty, embedding, content_blocks, quiz_questions, estimated_minutes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [conceptId, sectionId, courseId, userId, args.title, explanation.slice(0, 2000),
         JSON.stringify([]), args.order_index, 1, embedding ? toPgVector(embedding) : null,
         JSON.stringify(contentBlocks), JSON.stringify(quizQuestions), args.estimated_minutes],
      );

      lessonCount++;
      onProgress?.('lesson', `Lesson ${lessonCount}: ${args.title}`);
      return { content: [{ type: 'text' as const, text: `Saved lesson: ${args.title}` }] };
    },
  );

  const chapterServer = createSdkMcpServer({
    name: 'studyforge',
    version: '1.0.0',
    tools: [saveLessonTool],
  });

  // Truncate chapter content to fit context
  const chapterText = chapter.content.slice(0, 15000);

  const prompt = `Create 2-4 bite-sized lessons from this chapter of a textbook. Each lesson should be ~5 minutes of reading.

CHAPTER: "${chapter.title}"
STUDENT LEVEL: ${level}
LEARNING GOALS: ${goals}

SOURCE MATERIAL:
${chapterText}

Instructions:
1. Break this chapter into 2-4 self-contained lessons
2. Each lesson must use the source material's terminology and examples
3. Supplement with your own analogies and explanations to make it clearer
4. Call save_lesson for each lesson IN ORDER (order_index starting at 0)
5. For any visual/geometric/physical/biological content: generate SVG illustrations using the "illustration" block type (labeled diagrams, not just text descriptions)
6. Include knowledge_graph blocks where concepts have clear relationships — use the right layout (radial/hierarchy/flow/cluster)
7. Make quiz questions that test understanding of the source material
8. Tag each content block with a "phase" field: "hook" (first blocks — why this matters), "core" (main content), "retrieval" (quiz/practice), "connection" (links to other concepts)`;

  const systemPrompt = `You are StudyForge, an expert at transforming textbook chapters into engaging, bite-sized lessons. Use the source material faithfully but make it more accessible. For visual subjects, draw SVG illustrations — label all parts clearly. Add knowledge graphs for concept relationships (choose layout based on relationship type). Create quizzes that test real understanding.`;

  try {
    for await (const message of query({
      prompt,
      options: {
        systemPrompt,
        mcpServers: { studyforge: chapterServer },
        allowedTools: ['mcp__studyforge__save_lesson', 'WebSearch'],
        permissionMode: 'bypassPermissions',
      },
    })) {
      // Just consume the stream
    }
  } catch (err: any) {
    onProgress?.('error', `Chapter "${chapter.title}" failed: ${err.message}`);
  }

  return lessonCount;
}

// ==================== Topic-based generation (with web research) ====================

async function generateFromTopic(
  config: CourseAgentConfig,
  onProgress?: ProgressCallback,
): Promise<void> {
  const { pool, fastify, userId, courseId, topic, level, goals } = config;

  let sectionCount = 0;
  let lessonCount = 0;

  const saveSectionTool = tool(
    'save_section',
    'Save a course section. Returns section ID. Call for each section in order.',
    {
      title: z.string(),
      description: z.string(),
      order_index: z.number().int(),
      lesson_count: z.number().int(),
    },
    async (args) => {
      const sectionId = uuid();
      await pool.query(
        `INSERT INTO topics (id, course_id, user_id, title, description, order_index, status, total_concepts)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [sectionId, courseId, userId, args.title, args.description, args.order_index,
         args.order_index === 0 ? 'available' : 'locked', args.lesson_count],
      );
      sectionCount++;
      onProgress?.('section', `Section: ${args.title}`);
      return { content: [{ type: 'text' as const, text: `Section saved: ${sectionId}` }] };
    },
  );

  const saveLessonTool = tool(
    'save_lesson',
    `Save a lesson with rich content blocks and quiz. content_blocks and quiz_questions must be JSON strings.

CONTENT BLOCK TYPES — choose the right tool for each idea:
- text: flowing prose, markdown supported. Use for explanations and context.
- key_term: { type, term, definition, example? } — one important vocabulary word with definition.
- comparison: side-by-side comparison of 2-4 items with bullet points each.
- callout: { type, variant ("tip"|"info"|"warning"|"example"), title?, body } — highlight tips, warnings, real-world examples.
- terminal: { type, language, code, output? } — for code/command examples.
- illustration: { type, caption, svg, alt? } — USE THIS for any visual/geometric/physical/biological subject. Generate a clean inline SVG (no width/height attrs, use viewBox="0 0 W H"). Label all parts. Use stroke="#818cf8" for lines, fill="none" or light fills, text font-size="13" fill="#c4b5fd". Examples: shapes, diagrams, anatomy, physics forces, chemical structures, charts.
- mermaid: { type, title?, code } — for concept relationships, hierarchies, processes, decision trees, and topic overviews. Use Mermaid syntax: graph TD/LR for flowcharts, mindmap for topic overviews, sequenceDiagram for interactions, classDiagram for structures, stateDiagram for state machines. Example: { "type": "mermaid", "title": "Types of Energy", "code": "mindmap\\n  root((Energy))\\n    Kinetic\\n      Thermal\\n      Mechanical\\n    Potential\\n      Gravitational\\n      Elastic" }

RULES:
- 4-6 blocks per lesson — keep lessons clean and scannable, not walls of content
- Always include 1 key_term block
- Always include 1 callout block
- Add 1 visual block (illustration or mermaid) when it aids understanding — don't force visuals where text is clearer
- 2-3 quiz questions per lesson
- Favor clarity and breathing room over density`,
    {
      section_id: z.string().describe('Section ID from save_section'),
      title: z.string(),
      order_index: z.number().int(),
      estimated_minutes: z.number().int().default(5),
      content_blocks: z.string().describe('JSON string of content blocks array'),
      quiz_questions: z.string().describe('JSON string of quiz questions array'),
    },
    async (args) => {
      const conceptId = uuid();
      let contentBlocks: any[], quizQuestions: any[];
      try { contentBlocks = JSON.parse(args.content_blocks); } catch {
        return { content: [{ type: 'text' as const, text: 'Error: invalid content_blocks JSON' }], isError: true };
      }
      try { quizQuestions = JSON.parse(args.quiz_questions); } catch {
        return { content: [{ type: 'text' as const, text: 'Error: invalid quiz_questions JSON' }], isError: true };
      }

      const explanation = contentBlocks.filter((b: any) => b.type === 'text').map((b: any) => b.markdown || '').join('\n\n');
      const embedding = await generateEmbedding(`${args.title}: ${explanation.slice(0, 500)}`, fastify);

      await pool.query(
        `INSERT INTO concepts (id, topic_id, course_id, user_id, title, explanation, key_points, order_index, difficulty, embedding, content_blocks, quiz_questions, estimated_minutes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [conceptId, args.section_id, courseId, userId, args.title, explanation.slice(0, 2000),
         JSON.stringify([]), args.order_index, 1, embedding ? toPgVector(embedding) : null,
         JSON.stringify(contentBlocks), JSON.stringify(quizQuestions), args.estimated_minutes],
      );

      lessonCount++;
      onProgress?.('lesson', `Lesson: ${args.title}`);
      return { content: [{ type: 'text' as const, text: `Saved: ${args.title}` }] };
    },
  );

  const markReadyTool = tool(
    'mark_course_ready',
    'Call ONCE when all sections and lessons are saved.',
    { title: z.string(), description: z.string() },
    async (args) => {
      await pool.query(
        `UPDATE courses SET title = $1, description = $2, total_concepts = $3, status = 'active', updated_at = NOW() WHERE id = $4`,
        [args.title, args.description, lessonCount, courseId],
      );
      onProgress?.('done', `Course ready: ${sectionCount} sections, ${lessonCount} lessons`);
      return { content: [{ type: 'text' as const, text: 'Course is now active.' }] };
    },
  );

  const topicServer = createSdkMcpServer({
    name: 'studyforge',
    version: '1.0.0',
    tools: [saveSectionTool, saveLessonTool, markReadyTool],
  });

  const prompt = `Create a comprehensive StudyForge course on: "${topic}"

Student level: ${level}
Learning goals: ${goals}

STEP 1 — RESEARCH (do ALL of these searches before planning):
a) Search "${topic} university course syllabus" to find how top universities structure this subject. Look for MIT OpenCourseWare, Coursera, Khan Academy, Stanford, or any .edu syllabus.
b) Search "${topic} key concepts" or "${topic} textbook table of contents" to identify the essential topics that must be covered.
c) Use WebFetch on the most relevant syllabus/outline URL to extract the actual topic list and learning objectives.
d) Note which topics appear across multiple syllabi — those are the non-negotiable core areas.

STEP 2 — PLAN THE CURRICULUM:
Based on your research, plan 3-6 sections that:
- Cover ALL key areas that university courses cover (don't skip foundational topics)
- Follow a logical progression (prerequisites before advanced topics)
- Match the student's level: ${level}
- Include both theory AND practical application/examples
- If universities split a subject into sub-areas (e.g., Geometry → Euclidean, Coordinate, Transformational), make sure each gets its own section or thorough coverage

STEP 3 — CREATE CONTENT:
- Call save_section for each section IN ORDER
- Call save_lesson for each lesson (2-4 per section) with rich content blocks
- Each lesson should have depth comparable to a university lecture, condensed into ~5 min of reading
- Include worked examples, not just definitions
- Call mark_course_ready when done

VISUAL CONTENT RULES:
- For any geometry, shapes, anatomy, physics, chemistry, or visual topic: generate SVG illustrations using the "illustration" block. Draw labeled diagrams (e.g., for triangles: draw the triangle with vertices labeled, mark equal sides/angles with tick marks).
- For concept relationships, hierarchies, processes, decision trees, and workflows: use "mermaid" blocks with Mermaid syntax.
  Supported: flowchart (graph TD/LR), sequenceDiagram, classDiagram, stateDiagram, mindmap, pie, erDiagram.
  Use flowcharts for step-by-step processes, mindmaps for topic overviews, sequence diagrams for interactions.
  Use mindmaps for "types of X" or "properties of X". Use flowcharts for multi-level trees, directional flows, labeled decision paths.
  Example: { "type": "mermaid", "title": "Cell Division Process", "code": "graph TD\\n  A[Cell] --> B[Interphase]\\n  B --> C[Mitosis]\\n  C --> D[Two Daughter Cells]" }
- Don't just describe visuals in text — actually draw them as SVG or mermaid diagrams.

LESSON PHASE STRUCTURE:
Each lesson's content_blocks should follow this 4-phase micro-lesson structure. Tag each content block with a "phase" field:
- "hook": First 1-2 blocks — real-world scenario, surprising fact, or "why this matters" to capture attention
- "core": Middle blocks — the main explanation, key terms, diagrams, worked examples
- "retrieval": Near the end — quiz_widget blocks or practice problems that test what was just taught
- "connection": Final block(s) — how this connects to prerequisites, upcoming topics, or real-world applications
Example: { "type": "text", "phase": "hook", "markdown": "Have you ever wondered why..." }

QUALITY BAR:
- A student completing this course should have knowledge comparable to finishing the equivalent university module
- Don't water down content — explain things simply but completely
- Every section should build toward a skill or understanding the student can apply`;

  const systemPrompt = `You are StudyForge, an expert curriculum designer who builds courses benchmarked against university-level education. Your process: (1) Research how top universities and platforms (MIT OCW, Khan Academy, Coursera) teach this subject, (2) Identify the essential topics that MUST be covered, (3) Structure content in a logical learning progression, (4) Create lessons with real depth — worked examples, visual diagrams, and conceptual understanding, not just surface-level definitions. For visual subjects, always draw SVG illustrations. Use mermaid diagrams to show concept relationships, hierarchies, processes, and workflows. The goal is that a student completing your course has genuinely learned the subject at a level comparable to a university intro course.`;

  for await (const message of query({
    prompt,
    options: {
      systemPrompt,
      mcpServers: { studyforge: topicServer },
      allowedTools: [
        'mcp__studyforge__save_section', 'mcp__studyforge__save_lesson',
        'mcp__studyforge__mark_course_ready', 'WebSearch', 'WebFetch',
      ],
      permissionMode: 'bypassPermissions',
    },
  })) {
    if (message.type === 'assistant' && message.message?.content) {
      for (const block of message.message.content) {
        if ('text' in block && block.text) {
          onProgress?.('thinking', block.text.slice(0, 150));
        }
      }
    }
  }
}

