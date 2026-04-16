import pg from 'pg';
import { FastifyInstance } from 'fastify';
import { CLAUDE_MODEL } from '@jarvis/shared';
import { anthropicClient } from './claude.js';
import { upsertEntity, upsertRelationship } from './knowledge-graph.js';
import { generateEmbeddings, toPgVector } from './embeddings.js';

const DIAGRAM_PROMPT = `Generate a simple visual diagram for this lesson concept as a JSON object. Return ONLY valid JSON.

The diagram should help visualize the concept with nodes and edges.

Return this structure:
{
  "nodes": [
    { "id": "n1", "label": "Short Label", "description": "Brief explanation", "type": "concept" }
  ],
  "edges": [
    { "source": "n1", "target": "n2", "label": "relationship" }
  ]
}

Rules:
- Use 3-7 nodes maximum
- Node types: "concept" (purple), "example" (blue), "detail" (green), "warning" (red)
- Keep labels SHORT (2-4 words)
- Descriptions: 1 sentence max
- Make it genuinely useful for understanding the concept`;

/**
 * Generate a visual diagram for a concept lesson.
 */
export async function generateLessonDiagram(
  conceptTitle: string,
  conceptExplanation: string,
): Promise<{ nodes: any[]; edges: any[] } | null> {
  try {
    const response = await anthropicClient.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: DIAGRAM_PROMPT,
      messages: [{
        role: 'user',
        content: `Concept: ${conceptTitle}\n\n${conceptExplanation.slice(0, 2000)}`,
      }],
    });

    const text = response.content.find((b) => b.type === 'text')?.text;
    if (!text) return null;

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const match = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
      if (match) parsed = JSON.parse(match[1]);
      else return null;
    }

    if (!parsed.nodes || !Array.isArray(parsed.nodes)) return null;
    return { nodes: parsed.nodes, edges: parsed.edges || [] };
  } catch {
    return null;
  }
}

/**
 * Extract KG entities from a course's concepts and link them.
 */
export async function extractCourseKnowledge(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  courseId: string,
): Promise<void> {
  try {
    const concepts = await pool.query(
      `SELECT c.title, c.explanation, t.title as topic_title
       FROM concepts c JOIN topics t ON c.topic_id = t.id
       WHERE c.course_id = $1 AND c.user_id = $2
       ORDER BY t.order_index, c.order_index`,
      [courseId, userId],
    );

    if (concepts.rows.length === 0) return;

    // Extract key entities from concept titles
    const entityNames = concepts.rows.map((c: any) => c.title);
    const descriptions = concepts.rows.map((c: any) => `${c.title}: ${c.explanation.slice(0, 200)}`);
    const embeddings = await generateEmbeddings(descriptions, fastify);

    const entityIds: Map<string, string> = new Map();

    for (let i = 0; i < concepts.rows.length; i++) {
      const c = concepts.rows[i];
      const embeddingStr = embeddings[i] ? toPgVector(embeddings[i]!) : null;
      const entity = await upsertEntity(pool, userId, {
        name: c.title,
        entity_type: 'concept',
        description: c.explanation.slice(0, 300),
        embedding: embeddingStr,
      });
      entityIds.set(c.title, entity.id);
    }

    // Create relationships between sequential concepts within same topic
    let prevTopicTitle = '';
    let prevEntityId = '';
    for (const c of concepts.rows) {
      const entityId = entityIds.get(c.title);
      if (!entityId) continue;

      if (prevEntityId && prevTopicTitle === c.topic_title) {
        await upsertRelationship(pool, userId, {
          source_entity_id: prevEntityId,
          target_entity_id: entityId,
          relationship_type: 'leads_to',
          label: 'leads to',
        });
      }
      prevTopicTitle = c.topic_title;
      prevEntityId = entityId;
    }
  } catch {
    // Non-fatal
  }
}
