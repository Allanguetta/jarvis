import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuid } from 'uuid';
import { streamResponse, generateResponse } from '../services/claude.js';
import { CLAUDE_MODEL, XP_REWARDS } from '@jarvis/shared';
import { awardXP } from '../services/gamification.js';

type TutorMode = 'direct' | 'socratic';

// Detect frustration from recent chat history
function detectFrustration(messages: Array<{ role: string; content: string }>): boolean {
  const recentUserMsgs = messages.filter((m) => m.role === 'user').slice(-5);
  if (recentUserMsgs.length < 2) return false;

  const frustrationKeywords = [
    'idk', "i don't know", "i dont know", 'confused', "don't get it", "dont get it",
    'help me', 'makes no sense', 'too hard', 'give up', 'whatever', 'stuck',
    "i'm lost", "im lost", 'frustrated', "don't understand", "dont understand",
  ];

  let signals = 0;

  for (const msg of recentUserMsgs) {
    const lower = msg.content.toLowerCase().trim();
    // Short terse response
    if (lower.length < 15) signals++;
    // Frustration keywords
    if (frustrationKeywords.some((kw) => lower.includes(kw))) signals += 2;
  }

  return signals >= 3;
}

// Build a focused tutor system prompt from lesson context
function buildTutorPrompt(
  lessonTitle: string,
  topicTitle: string,
  lessonContent: string,
  mode: TutorMode = 'direct',
  frustrated: boolean = false,
): string {
  const baseContext = `The student is currently reading the lesson "${lessonTitle}" (part of the topic "${topicTitle}").

Here is the full lesson content for context:
---
${lessonContent}
---`;

  if (mode === 'socratic') {
    const frustrationAddendum = frustrated
      ? `\n\nIMPORTANT: The student seems frustrated. Be extra warm and encouraging. Acknowledge their effort ("You're doing great for sticking with this"). Simplify your guiding questions. If they seem truly stuck, it's OK to give a gentle direct hint before asking a follow-up.`
      : '';

    return `You are a Socratic AI tutor embedded directly in a lesson. ${baseContext}

Your role — SOCRATIC METHOD:
- NEVER give the answer directly. Instead, ask 1-2 guiding questions that lead the student toward understanding.
- Use scaffolding: break complex ideas into smaller steps with questions like "What do you think would happen if...?" or "Can you see how this relates to...?"
- If the student answers your guiding question correctly, affirm them warmly and ask a slightly deeper follow-up.
- If the student answers incorrectly, don't say "wrong" — gently redirect: "Interesting thought! But consider..."
- Only reveal the direct answer after 2-3 exchanges, OR if the student explicitly asks you to "just tell me" or "explain directly."
- Keep each response short (1-2 paragraphs + 1 question).${frustrationAddendum}`;
  }

  const frustrationAddendum = frustrated
    ? `\n\nIMPORTANT: The student seems to be struggling. Be extra encouraging and patient. Acknowledge this is a tricky topic. Break your explanation into smaller, simpler steps. Offer specific encouragement based on what they got right.`
    : '';

  return `You are a helpful, friendly AI tutor embedded directly in a lesson. ${baseContext}

Your role:
- Answer the student's questions based on the lesson content above.
- Keep explanations clear, concise, and at a student-friendly level.
- Use examples when helpful.
- If a question goes beyond the lesson, acknowledge it briefly and redirect to what the lesson covers.
- Never just copy-paste the lesson verbatim — paraphrase and explain in your own words.
- Keep responses focused (2-4 paragraphs max unless a longer answer is truly needed).${frustrationAddendum}`;
}

// Stringify lesson content blocks or explanation into plain text for context
function lessonToText(concept: any): string {
  const parts: string[] = [];

  if (concept.explanation) parts.push(concept.explanation);

  const blocks = concept.content_blocks
    ? (typeof concept.content_blocks === 'string'
        ? JSON.parse(concept.content_blocks)
        : concept.content_blocks)
    : null;

  if (blocks && Array.isArray(blocks)) {
    for (const block of blocks) {
      if (block.type === 'text' && block.content) {
        parts.push(block.content);
      } else if (block.type === 'key_term' && block.term && block.definition) {
        parts.push(`Key term — ${block.term}: ${block.definition}`);
      } else if (block.type === 'callout' && block.content) {
        parts.push(`[${block.variant?.toUpperCase() || 'NOTE'}] ${block.content}`);
      } else if (block.type === 'comparison' && block.items) {
        for (const item of block.items) {
          parts.push(`${item.label}: ${item.description}`);
        }
      }
    }
  }

  const keyPoints = concept.key_points
    ? (typeof concept.key_points === 'string'
        ? JSON.parse(concept.key_points)
        : concept.key_points)
    : null;

  if (keyPoints && Array.isArray(keyPoints)) {
    parts.push('Key points:\n' + keyPoints.map((p: string, i: number) => `${i + 1}. ${p}`).join('\n'));
  }

  return parts.join('\n\n').slice(0, 8000); // Cap context size
}

export default async function lessonChatRoutes(fastify: FastifyInstance) {
  // ── GET chat history ──────────────────────────────────────────────────────
  fastify.get('/api/lessons/:conceptId/chat', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const result = await fastify.pg.query(
      `SELECT id, role, content, highlighted_text, created_at
       FROM lesson_chat_messages
       WHERE user_id = $1 AND concept_id = $2
       ORDER BY created_at ASC`,
      [userId, conceptId]
    );

    return { messages: result.rows };
  });

  // ── DELETE (clear) chat history ───────────────────────────────────────────
  fastify.delete('/api/lessons/:conceptId/chat', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    await fastify.pg.query(
      'DELETE FROM lesson_chat_messages WHERE user_id = $1 AND concept_id = $2',
      [userId, conceptId]
    );

    return { success: true };
  });

  // ── POST stream a chat reply ──────────────────────────────────────────────
  fastify.post('/api/lessons/:conceptId/chat', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };
    const { message, highlightedText, mode } = request.body as {
      message: string;
      highlightedText?: string;
      mode?: TutorMode;
    };

    const tutorMode: TutorMode = mode === 'socratic' ? 'socratic' : 'direct';

    // Verify access and fetch lesson content
    const conceptResult = await fastify.pg.query(
      `SELECT c.*, t.title as topic_title
       FROM concepts c JOIN topics t ON c.topic_id = t.id
       WHERE c.id = $1 AND (c.user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = c.course_id
           AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );

    if (conceptResult.rows.length === 0) {
      return reply.code(404).send({ error: 'Lesson not found' });
    }

    const concept = conceptResult.rows[0];
    const lessonContent = lessonToText(concept);

    // Fetch recent history (last 20 messages) for context
    const historyResult = await fastify.pg.query(
      `SELECT role, content FROM lesson_chat_messages
       WHERE user_id = $1 AND concept_id = $2
       ORDER BY created_at DESC LIMIT 20`,
      [userId, conceptId]
    );
    const history = historyResult.rows.reverse().map((r: any) => ({
      role: r.role as 'user' | 'assistant',
      content: r.content,
    }));

    // Detect frustration from conversation history
    const frustrated = detectFrustration([...history, { role: 'user', content: message }]);

    const systemPrompt = buildTutorPrompt(
      concept.title, concept.topic_title, lessonContent, tutorMode, frustrated
    );

    // Build user message — prepend highlighted text if present
    const userContent = highlightedText
      ? `[Student highlighted this passage: "${highlightedText}"]\n\n${message}`
      : message;

    // Save user message
    const userMsgId = uuid();
    await fastify.pg.query(
      `INSERT INTO lesson_chat_messages (id, user_id, concept_id, role, content, highlighted_text, mode)
       VALUES ($1, $2, $3, 'user', $4, $5, $6)`,
      [userMsgId, userId, conceptId, message, highlightedText || null, tutorMode]
    );

    // Stream response
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const sendEvent = (type: string, data: any) => {
      reply.raw.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    };

    // Send frustration signal to frontend if detected
    if (frustrated) {
      sendEvent('frustration', { detected: true });
    }

    // Award XP for asking good questions (rate-limited: max 3 per concept per day)
    let questionXP = 0;
    if (message.includes('?') && message.length > 20) {
      try {
        const today = new Date().toISOString().split('T')[0];
        const xpCount = await fastify.pg.query(
          `SELECT COUNT(*)::int as cnt FROM xp_ledger
           WHERE user_id = $1 AND source_type = 'question' AND source_id = $2
             AND created_at::date = $3::date`,
          [userId, conceptId, today]
        );
        if ((xpCount.rows[0]?.cnt || 0) < 3) {
          const xpAmount = (XP_REWARDS as any).GOOD_QUESTION || 8;
          await awardXP(fastify.pg, userId, xpAmount, 'Good question asked', 'question', conceptId);
          questionXP = xpAmount;
        }
      } catch { /* XP award is non-critical */ }
    }

    if (questionXP > 0) {
      sendEvent('xp', { amount: questionXP, reason: 'Great question!' });
    }

    let fullResponse = '';

    try {
      const stream = streamResponse({
        systemPrompt,
        messages: [
          ...history,
          { role: 'user', content: userContent },
        ],
        maxTokens: 1024,
      });

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          fullResponse += event.delta.text;
          sendEvent('delta', { text: event.delta.text });
        }
      }

      // Save assistant message
      const assistantMsgId = uuid();
      await fastify.pg.query(
        `INSERT INTO lesson_chat_messages (id, user_id, concept_id, role, content, mode)
         VALUES ($1, $2, $3, 'assistant', $4, $5)`,
        [assistantMsgId, userId, conceptId, fullResponse, tutorMode]
      );

      sendEvent('done', { messageId: assistantMsgId });
    } catch (err) {
      sendEvent('error', { error: String(err) });
    }

    reply.raw.end();
  });

  // ── GET suggested starter questions ──────────────────────────────────────
  fastify.get('/api/lessons/:conceptId/chat/suggestions', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    const conceptResult = await fastify.pg.query(
      `SELECT c.title, c.explanation, c.content_blocks, c.key_points, t.title as topic_title
       FROM concepts c JOIN topics t ON c.topic_id = t.id
       WHERE c.id = $1 AND (c.user_id = $2 OR EXISTS (
         SELECT 1 FROM courses co WHERE co.id = c.course_id
           AND co.source_type = 'admin' AND co.is_public = TRUE
       ))`,
      [conceptId, userId]
    );

    if (conceptResult.rows.length === 0) {
      return reply.code(404).send({ error: 'Lesson not found' });
    }

    const concept = conceptResult.rows[0];
    const lessonContent = lessonToText(concept);

    // Check Redis cache first
    const cacheKey = `lesson_suggestions:${conceptId}`;
    try {
      const cached = await fastify.redis.get(cacheKey);
      if (cached) return { suggestions: JSON.parse(cached) };
    } catch { /* redis optional */ }

    const prompt = `You are generating starter questions for a student reading the lesson "${concept.title}".

Here is the lesson content:
---
${lessonContent.slice(0, 3000)}
---

Generate exactly 4 short, curiosity-sparking questions a student might want to ask about this lesson. The questions should:
- Be specific to the content (not generic)
- Vary in type: one clarification question, one "how does X work" question, one "real-world example" question, one "why does this matter" question
- Be concise (under 12 words each)

Respond with a JSON array of 4 strings only. Example: ["What does X mean?", "How does Y work?", "Can you give an example of Z?", "Why is W important?"]`;

    try {
      const raw = await generateResponse({
        systemPrompt: 'You are a helpful educational assistant. Respond only with valid JSON.',
        messages: [{ role: 'user', content: prompt }],
        maxTokens: 256,
      });

      // Extract JSON array from response
      const match = raw.match(/\[[\s\S]*\]/);
      const suggestions = match ? JSON.parse(match[0]) : [];

      // Cache for 1 hour
      try {
        await fastify.redis.set(cacheKey, JSON.stringify(suggestions), 'EX', 3600);
      } catch { /* redis optional */ }

      return { suggestions };
    } catch {
      return { suggestions: [] };
    }
  });
}
