import pg from 'pg';
import crypto from 'crypto';
import { FastifyInstance } from 'fastify';
import type { KGEntity, KGRelationship, KGSubgraph, KGEntityType, CanvasData } from '@jarvis/shared';
import { generateEmbedding, toPgVector } from './embeddings.js';

export async function upsertEntity(
  pool: pg.Pool,
  userId: string,
  data: { name: string; entity_type: KGEntityType; description: string; embedding?: string | null },
): Promise<KGEntity> {
  const id = crypto.randomUUID();
  const result = await pool.query(
    `INSERT INTO kg_entities (id, user_id, name, entity_type, description, embedding)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, lower(name), entity_type)
     DO UPDATE SET
       mention_count = kg_entities.mention_count + 1,
       last_seen_at = NOW(),
       description = CASE
         WHEN length(EXCLUDED.description) > length(kg_entities.description) THEN EXCLUDED.description
         ELSE kg_entities.description
       END,
       embedding = COALESCE(EXCLUDED.embedding, kg_entities.embedding)
     RETURNING *`,
    [id, userId, data.name, data.entity_type, data.description, data.embedding || null],
  );
  return result.rows[0];
}

export async function upsertRelationship(
  pool: pg.Pool,
  userId: string,
  data: { source_entity_id: string; target_entity_id: string; relationship_type: string; label: string },
): Promise<KGRelationship> {
  const id = crypto.randomUUID();
  const result = await pool.query(
    `INSERT INTO kg_relationships (id, user_id, source_entity_id, target_entity_id, relationship_type, label)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, source_entity_id, target_entity_id, relationship_type)
     DO UPDATE SET
       strength = LEAST(kg_relationships.strength + 0.1, 1.0),
       updated_at = NOW(),
       label = CASE WHEN length(EXCLUDED.label) > length(kg_relationships.label) THEN EXCLUDED.label ELSE kg_relationships.label END
     RETURNING *`,
    [id, userId, data.source_entity_id, data.target_entity_id, data.relationship_type, data.label],
  );
  return result.rows[0];
}

export async function addEntitySource(
  pool: pg.Pool,
  entityId: string,
  sessionId: string | null,
  messageId: string | null,
  excerpt: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO kg_entity_sources (entity_id, session_id, message_id, excerpt)
     VALUES ($1, $2, $3, $4)`,
    [entityId, sessionId, messageId, excerpt],
  );
}

export async function getFullGraph(
  pool: pg.Pool,
  userId: string,
  limit = 200,
): Promise<KGSubgraph> {
  const entitiesResult = await pool.query(
    `SELECT id, user_id, name, entity_type, description, properties, mention_count, first_seen_at, last_seen_at
     FROM kg_entities WHERE user_id = $1
     ORDER BY mention_count DESC LIMIT $2`,
    [userId, limit],
  );

  const entityIds = entitiesResult.rows.map((e: KGEntity) => e.id);
  if (entityIds.length === 0) {
    return { entities: [], relationships: [] };
  }

  const relsResult = await pool.query(
    `SELECT id, source_entity_id, target_entity_id, relationship_type, label, strength, properties
     FROM kg_relationships
     WHERE user_id = $1 AND source_entity_id = ANY($2) AND target_entity_id = ANY($2)`,
    [userId, entityIds],
  );

  return { entities: entitiesResult.rows, relationships: relsResult.rows };
}

export async function getEntityNeighbors(
  pool: pg.Pool,
  userId: string,
  entityId: string,
  depth = 1,
): Promise<KGSubgraph> {
  // Recursive CTE for N-depth neighbor traversal
  const result = await pool.query(
    `WITH RECURSIVE neighbors AS (
       SELECT $3::text AS entity_id, 0 AS depth
       UNION
       SELECT CASE WHEN r.source_entity_id = n.entity_id THEN r.target_entity_id ELSE r.source_entity_id END,
              n.depth + 1
       FROM neighbors n
       JOIN kg_relationships r ON (r.source_entity_id = n.entity_id OR r.target_entity_id = n.entity_id)
       WHERE r.user_id = $1 AND n.depth < $2
     )
     SELECT DISTINCT entity_id FROM neighbors`,
    [userId, depth, entityId],
  );

  const entityIds = result.rows.map((r: { entity_id: string }) => r.entity_id);
  if (entityIds.length === 0) {
    return { entities: [], relationships: [] };
  }

  const [entitiesResult, relsResult] = await Promise.all([
    pool.query(
      `SELECT id, user_id, name, entity_type, description, properties, mention_count, first_seen_at, last_seen_at
       FROM kg_entities WHERE user_id = $1 AND id = ANY($2)`,
      [userId, entityIds],
    ),
    pool.query(
      `SELECT id, source_entity_id, target_entity_id, relationship_type, label, strength, properties
       FROM kg_relationships
       WHERE user_id = $1 AND source_entity_id = ANY($2) AND target_entity_id = ANY($2)`,
      [userId, entityIds],
    ),
  ]);

  return { entities: entitiesResult.rows, relationships: relsResult.rows };
}

export async function searchEntities(
  pool: pg.Pool,
  userId: string,
  embedding: number[],
  limit = 10,
): Promise<KGEntity[]> {
  const result = await pool.query(
    `SELECT id, user_id, name, entity_type, description, properties, mention_count, first_seen_at, last_seen_at,
            1 - (embedding <=> $3) as similarity
     FROM kg_entities
     WHERE user_id = $1 AND embedding IS NOT NULL
     ORDER BY embedding <=> $3
     LIMIT $2`,
    [userId, limit, toPgVector(embedding)],
  );
  return result.rows;
}

export async function searchEntitiesByText(
  pool: pg.Pool,
  userId: string,
  query: string,
  limit = 10,
): Promise<KGEntity[]> {
  const result = await pool.query(
    `SELECT id, user_id, name, entity_type, description, properties, mention_count, first_seen_at, last_seen_at
     FROM kg_entities
     WHERE user_id = $1 AND (name ILIKE $2 OR description ILIKE $2)
     ORDER BY mention_count DESC LIMIT $3`,
    [userId, `%${query}%`, limit],
  );
  return result.rows;
}

export async function getRelevantSubgraph(
  pool: pg.Pool,
  userId: string,
  embedding: number[],
  limit = 8,
): Promise<KGSubgraph> {
  const entities = await searchEntities(pool, userId, embedding, limit);
  if (entities.length === 0) {
    return { entities: [], relationships: [] };
  }

  const entityIds = entities.map((e) => e.id);
  const relsResult = await pool.query(
    `SELECT id, source_entity_id, target_entity_id, relationship_type, label, strength, properties
     FROM kg_relationships
     WHERE user_id = $1 AND source_entity_id = ANY($2) AND target_entity_id = ANY($2)`,
    [userId, entityIds],
  );

  return { entities, relationships: relsResult.rows };
}

export async function updateEntity(
  pool: pg.Pool,
  userId: string,
  entityId: string,
  data: { name?: string; description?: string; entity_type?: KGEntityType },
): Promise<KGEntity | null> {
  const sets: string[] = [];
  const values: unknown[] = [entityId, userId];
  let idx = 3;

  if (data.name !== undefined) {
    sets.push(`name = $${idx++}`);
    values.push(data.name);
  }
  if (data.description !== undefined) {
    sets.push(`description = $${idx++}`);
    values.push(data.description);
  }
  if (data.entity_type !== undefined) {
    sets.push(`entity_type = $${idx++}`);
    values.push(data.entity_type);
  }

  if (sets.length === 0) return null;

  const result = await pool.query(
    `UPDATE kg_entities SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`,
    values,
  );
  return result.rows[0] || null;
}

export async function deleteEntity(
  pool: pg.Pool,
  userId: string,
  entityId: string,
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM kg_entities WHERE id = $1 AND user_id = $2`,
    [entityId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteRelationship(
  pool: pg.Pool,
  userId: string,
  relationshipId: string,
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM kg_relationships WHERE id = $1 AND user_id = $2`,
    [relationshipId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function getEntityStats(
  pool: pg.Pool,
  userId: string,
): Promise<{ total_entities: number; total_relationships: number; by_type: Record<string, number> }> {
  const [entityCount, relCount, byType] = await Promise.all([
    pool.query(`SELECT count(*)::int as count FROM kg_entities WHERE user_id = $1`, [userId]),
    pool.query(`SELECT count(*)::int as count FROM kg_relationships WHERE user_id = $1`, [userId]),
    pool.query(
      `SELECT entity_type, count(*)::int as count FROM kg_entities WHERE user_id = $1 GROUP BY entity_type`,
      [userId],
    ),
  ]);

  const byTypeMap: Record<string, number> = {};
  for (const row of byType.rows) {
    byTypeMap[row.entity_type] = row.count;
  }

  return {
    total_entities: entityCount.rows[0].count,
    total_relationships: relCount.rows[0].count,
    by_type: byTypeMap,
  };
}

export async function linkCanvasToKG(
  pool: pg.Pool,
  userId: string,
  canvas: CanvasData,
): Promise<void> {
  for (const node of canvas.nodes) {
    const result = await pool.query(
      `SELECT id FROM kg_entities WHERE user_id = $1 AND lower(name) = lower($2) LIMIT 1`,
      [userId, node.label],
    );
    if (result.rows.length > 0) {
      await pool.query(
        `INSERT INTO kg_entity_canvas_links (entity_id, canvas_node_id)
         VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [result.rows[0].id, node.id],
      );
    }
  }
}

export async function getEntitySources(
  pool: pg.Pool,
  entityId: string,
): Promise<Array<{ session_id: string; message_id: string; excerpt: string; created_at: string }>> {
  const result = await pool.query(
    `SELECT session_id, message_id, excerpt, created_at FROM kg_entity_sources
     WHERE entity_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [entityId],
  );
  return result.rows;
}
