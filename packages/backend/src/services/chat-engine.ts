import pg from 'pg';
import { FastifyInstance } from 'fastify';
import {
  JARVIS_SYSTEM_PROMPT,
  CLAUDE_MODEL,
  DEFAULTS,
} from '@jarvis/shared';
import type { SearchResult, ChatStreamEvent, CanvasData } from '@jarvis/shared';
import { anthropicClient } from './claude.js';
import { unifiedSearch } from './search.js';
import { recallMemories } from './memory.js';
import { storeMemory } from './memory.js';
import {
  createSession,
  storeMessage,
  updateSessionTitle,
} from './session.js';
import { createCanvas } from './canvas.js';
import { getRelevantSubgraph, linkCanvasToKG } from './knowledge-graph.js';
import { extractKnowledge } from './knowledge-extraction.js';
import { generateEmbedding, toPgVector } from './embeddings.js';

export async function* chatStream(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  message: string,
  sessionId?: string,
  history?: Array<{ role: 'user' | 'assistant'; content: string }>,
): AsyncGenerator<ChatStreamEvent> {
  // 1. Create session if none provided
  let sid = sessionId;
  const isNewSession = !sid;
  if (!sid) {
    const session = await createSession(pool, userId);
    sid = session.id;
    yield { type: 'session', data: { id: sid } };
  }

  // 2. Run search + profile memory recall + KG context in parallel
  let messageEmbedding: number[] | null = null;
  try {
    messageEmbedding = await generateEmbedding(message, fastify);
  } catch {
    // Embedding unavailable, proceed without KG context
  }
  const [searchResults, profileMemories, kgSubgraph] = await Promise.all([
    unifiedSearch(pool, fastify, userId, message).catch(() => [] as SearchResult[]),
    recallMemories(pool, fastify, userId, message, 5).catch(() => []),
    messageEmbedding
      ? getRelevantSubgraph(pool, userId, messageEmbedding, 8).catch(() => ({ entities: [], relationships: [] }))
      : Promise.resolve({ entities: [], relationships: [] }),
  ]);

  // 3. Build enriched system prompt
  let systemPrompt = JARVIS_SYSTEM_PROMPT;

  // Add user context from profile memories
  if (profileMemories.length > 0) {
    const profileContext = profileMemories
      .map((m: any) => m.content)
      .join('\n');
    systemPrompt += `\n\nWhat you know about the user:\n${profileContext}`;
  }

  // Add search context
  if (searchResults.length > 0) {
    const contextParts = searchResults.map((r, i) => {
      const tag = r.source === 'web' ? '[Web]' : r.source === 'memory' ? '[Memory]' : '[Docs]';
      return `${tag} ${r.title}${r.url ? ` (${r.url})` : ''}\n${r.content}`;
    });
    systemPrompt += `\n\nRelevant context:\n${contextParts.join('\n\n')}`;
  }

  // Add knowledge graph context
  if (kgSubgraph.entities.length > 0) {
    const entityDescs = kgSubgraph.entities
      .map((e: any) => `${e.name} (${e.entity_type}) - ${e.description}`)
      .join('; ');
    const relDescs = kgSubgraph.relationships
      .map((r: any) => {
        const src = kgSubgraph.entities.find((e: any) => e.id === r.source_entity_id);
        const tgt = kgSubgraph.entities.find((e: any) => e.id === r.target_entity_id);
        return src && tgt ? `${src.name} --${r.label || r.relationship_type}--> ${tgt.name}` : null;
      })
      .filter(Boolean)
      .join('; ');
    systemPrompt += `\n\nYour knowledge graph about the user:\nEntities: ${entityDescs}`;
    if (relDescs) {
      systemPrompt += `\nRelationships: ${relDescs}`;
    }
  }

  // 4. Yield sources
  if (searchResults.length > 0) {
    yield { type: 'sources', data: searchResults };
  }

  // 5. Build messages
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  if (history) {
    messages.push(...history.slice(-DEFAULTS.maxHistoryMessages));
  }
  messages.push({ role: 'user', content: message });

  // 6. Stream Claude response, filtering canvas blocks from delta output
  let fullResponse = '';
  let canvasBuffer = '';
  let insideCanvasBlock = false;
  const stream = anthropicClient.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: DEFAULTS.maxTokens,
    system: systemPrompt,
    messages,
  });

  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      fullResponse += event.delta.text;

      // Filter canvas blocks from streamed deltas
      if (insideCanvasBlock) {
        canvasBuffer += event.delta.text;
        // Check if canvas block closed
        if (canvasBuffer.includes('```')) {
          insideCanvasBlock = false;
          // Don't emit anything from canvas block
        }
      } else {
        // Check if a canvas block is starting
        const pending = canvasBuffer + event.delta.text;
        // Look for ```canvas pattern (may arrive across multiple deltas)
        const canvasStart = pending.indexOf('```canvas');
        if (canvasStart !== -1) {
          // Emit text before the canvas block
          const textBefore = pending.slice(0, canvasStart);
          if (textBefore.trim()) {
            yield { type: 'delta', data: textBefore };
          }
          insideCanvasBlock = true;
          canvasBuffer = pending.slice(canvasStart);
        } else if (pending.includes('`') && !pending.includes('```canvas') && pending.endsWith('`')) {
          // Might be start of ```, hold it
          canvasBuffer = pending;
        } else {
          // Not a canvas block — yield all buffered content plus current delta
          canvasBuffer = '';
          yield { type: 'delta', data: pending };
        }
      }
    }
  }

  // 7. Extract canvas from full response and persist
  const extraction = extractCanvasFromResponse(fullResponse);
  const cleanedResponse = extraction ? extraction.cleanedResponse : fullResponse;

  if (extraction) {
    try {
      const savedCanvas = await createCanvas(pool, userId, sid, extraction.canvasData);
      yield { type: 'canvas', data: savedCanvas };
      // Auto-link canvas nodes to KG entities
      linkCanvasToKG(pool, userId, savedCanvas).catch(() => {});
    } catch (err) {
      // Canvas save failed, non-fatal
    }
  }

  // 8. Store messages in DB (with cleaned response, no canvas JSON)
  await storeMessage(pool, sid, 'user', message);
  await storeMessage(pool, sid, 'assistant', cleanedResponse, searchResults.length > 0 ? searchResults : null);

  // 9. Auto-extract and store profile facts + knowledge graph entities
  extractAndStoreMemory(pool, fastify, userId, message).catch(() => {});
  extractKnowledge(pool, fastify, userId, sid, message, cleanedResponse).catch(() => {});

  // 10. Generate title if first message
  if (isNewSession) {
    generateTitle(pool, userId, sid, message, cleanedResponse)
      .then((title) => {})
      .catch(() => {});
    const shortTitle = message.length > 60 ? message.slice(0, 57) + '...' : message;
    yield { type: 'title', data: shortTitle };
  }

  // 11. Done
  yield { type: 'done', data: '' };
}

async function generateTitle(
  pool: pg.Pool,
  userId: string,
  sessionId: string,
  userMessage: string,
  assistantResponse: string,
): Promise<string> {
  try {
    const response = await anthropicClient.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 50,
      system: 'Generate a very short title (3-6 words) for this conversation. Return only the title text, nothing else.',
      messages: [
        { role: 'user', content: userMessage },
        { role: 'assistant', content: assistantResponse.slice(0, 500) },
      ],
    });
    const textBlock = response.content.find((b) => b.type === 'text');
    const title = textBlock?.text?.trim() || userMessage.slice(0, 60);
    await updateSessionTitle(pool, sessionId, userId, title);
    return title;
  } catch {
    return userMessage.slice(0, 60);
  }
}

function extractCanvasFromResponse(response: string): { canvasData: CanvasData; cleanedResponse: string } | null {
  const match = response.match(/```canvas\s*\n([\s\S]*?)\n```/);
  if (!match) return null;

  try {
    const parsed = JSON.parse(match[1]);

    // Validate structure
    if (!parsed.title || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) return null;
    if (parsed.nodes.length === 0) return null;

    // Ensure all nodes have required fields
    for (const node of parsed.nodes) {
      if (!node.id || !node.nodeType || !node.label) return null;
    }

    const canvasData: CanvasData = {
      id: parsed.id || require('crypto').randomUUID(),
      title: parsed.title,
      description: parsed.description,
      nodes: parsed.nodes,
      edges: parsed.edges,
    };

    const cleanedResponse = response.replace(/\s*```canvas\s*\n[\s\S]*?\n```\s*/, '').trim();

    return { canvasData, cleanedResponse };
  } catch {
    return null;
  }
}

async function extractAndStoreMemory(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  message: string,
): Promise<void> {
  // Simple heuristic: if user says "I am...", "I work...", "My name is...", etc., store as profile
  const profilePatterns = [
    /\bmy name is\b/i,
    /\bi am a?\b/i,
    /\bi work (?:at|for|as)\b/i,
    /\bi live in\b/i,
    /\bi prefer\b/i,
    /\bremember that\b/i,
  ];

  if (profilePatterns.some((p) => p.test(message))) {
    await storeMemory(pool, fastify, userId, message, 'profile');
  }
}
