import pg from 'pg';
import { FastifyInstance } from 'fastify';
import type { KGExtractionResult, KGEntityType } from '@jarvis/shared';
import { CLAUDE_MODEL } from '@jarvis/shared';
import { anthropicClient } from './claude.js';
import { generateEmbeddings, toPgVector } from './embeddings.js';
import { upsertEntity, upsertRelationship, addEntitySource } from './knowledge-graph.js';

const EXTRACTION_PROMPT = `Extract entities and relationships from this conversation exchange.

Return ONLY valid JSON in this exact format:
{
  "entities": [
    { "name": "Entity Name", "entity_type": "person|technology|concept|place|organization|project|event|other", "description": "Brief description" }
  ],
  "relationships": [
    { "source": "Entity Name", "target": "Entity Name", "type": "verb_phrase", "label": "human readable label" }
  ]
}

Rules:
- Extract specific, named entities only (not generic words)
- entity_type must be one of: person, technology, concept, place, organization, project, event, other
- relationship type should be a snake_case verb phrase (e.g. uses, works_at, built_with)
- Keep descriptions concise (1 sentence)
- If no meaningful entities found, return {"entities":[],"relationships":[]}
- Do NOT include markdown formatting, just raw JSON`;

const VALID_ENTITY_TYPES: KGEntityType[] = ['person', 'technology', 'concept', 'place', 'organization', 'project', 'event', 'other'];

export async function extractKnowledge(
  pool: pg.Pool,
  fastify: FastifyInstance,
  userId: string,
  sessionId: string,
  userMessage: string,
  assistantResponse: string,
): Promise<void> {
  // Skip very short messages and greetings
  if (userMessage.length < 20) return;
  const greetings = /^(hi|hello|hey|thanks|thank you|ok|okay|sure|yes|no|bye|goodbye)\b/i;
  if (greetings.test(userMessage.trim())) return;

  // Truncate to save tokens
  const truncatedUser = userMessage.slice(0, 1000);
  const truncatedAssistant = assistantResponse.slice(0, 2000);

  try {
    const response = await anthropicClient.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: EXTRACTION_PROMPT,
      messages: [
        {
          role: 'user',
          content: `User: ${truncatedUser}\n\nAssistant: ${truncatedAssistant}`,
        },
      ],
    });

    const textBlock = response.content.find((b) => b.type === 'text');
    if (!textBlock?.text) return;

    let extraction: KGExtractionResult;
    try {
      extraction = JSON.parse(textBlock.text);
    } catch {
      // Try to extract JSON from markdown fences
      const jsonMatch = textBlock.text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
      if (jsonMatch) {
        extraction = JSON.parse(jsonMatch[1]);
      } else {
        return;
      }
    }

    if (!extraction.entities || extraction.entities.length === 0) return;

    // Filter invalid entity types
    extraction.entities = extraction.entities.filter(
      (e) => e.name && e.description && VALID_ENTITY_TYPES.includes(e.entity_type),
    );

    if (extraction.entities.length === 0) return;

    // Batch embed all entity descriptions
    const descriptions = extraction.entities.map((e) => `${e.name}: ${e.description}`);
    const embeddings = await generateEmbeddings(descriptions, fastify);

    // Upsert entities
    const entityMap = new Map<string, string>(); // name (lowercase) -> id
    for (let i = 0; i < extraction.entities.length; i++) {
      const e = extraction.entities[i];
      const embeddingStr = embeddings[i] ? toPgVector(embeddings[i]!) : null;
      const entity = await upsertEntity(pool, userId, {
        name: e.name,
        entity_type: e.entity_type,
        description: e.description,
        embedding: embeddingStr,
      });
      entityMap.set(e.name.toLowerCase(), entity.id);

      // Add provenance
      await addEntitySource(pool, entity.id, sessionId, null, userMessage.slice(0, 200));
    }

    // Upsert relationships
    if (extraction.relationships) {
      for (const rel of extraction.relationships) {
        const sourceId = entityMap.get(rel.source.toLowerCase());
        const targetId = entityMap.get(rel.target.toLowerCase());
        if (sourceId && targetId && sourceId !== targetId) {
          await upsertRelationship(pool, userId, {
            source_entity_id: sourceId,
            target_entity_id: targetId,
            relationship_type: rel.type,
            label: rel.label,
          });
        }
      }
    }
  } catch (err) {
    fastify.log.warn({ err }, 'Knowledge extraction failed (non-fatal)');
  }
}
