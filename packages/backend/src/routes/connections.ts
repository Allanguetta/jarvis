import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export default async function connectionRoutes(fastify: FastifyInstance) {
  // ── GET concept connections ───────────────────────────────────────────────
  fastify.get('/api/lessons/:conceptId/connections', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { conceptId } = request.params as { conceptId: string };

    // 1. Get the concept itself (with topic info)
    const conceptResult = await fastify.pg.query(
      `SELECT c.id, c.title, c.topic_id, c.order_index, t.course_id, t.order_index as topic_order
       FROM concepts c JOIN topics t ON c.topic_id = t.id
       WHERE c.id = $1`,
      [conceptId]
    );

    if (conceptResult.rows.length === 0) {
      return { buildingOn: [], leadsTo: [], crossLinks: [] };
    }

    const concept = conceptResult.rows[0];

    // 2. Prerequisites (building on) — from concept_prerequisites table
    const prereqResult = await fastify.pg.query(
      `SELECT c.id, c.title, cp.relationship_type as relationship, t.title as topic_title
       FROM concept_prerequisites cp
       JOIN concepts c ON c.id = cp.prerequisite_id
       JOIN topics t ON c.topic_id = t.id
       WHERE cp.concept_id = $1
       LIMIT 5`,
      [conceptId]
    );

    // 3. Next concepts (leads to) — concepts that have this as a prerequisite, or next in order
    const leadsToResult = await fastify.pg.query(
      `(
        SELECT c.id, c.title, cp.relationship_type as relationship, t.title as topic_title
        FROM concept_prerequisites cp
        JOIN concepts c ON c.id = cp.concept_id
        JOIN topics t ON c.topic_id = t.id
        WHERE cp.prerequisite_id = $1
        LIMIT 3
      )
      UNION
      (
        SELECT c.id, c.title, 'next_in_sequence' as relationship, t.title as topic_title
        FROM concepts c
        JOIN topics t ON c.topic_id = t.id
        WHERE c.topic_id = $2 AND c.order_index = $3 + 1
        LIMIT 1
      )
      LIMIT 5`,
      [conceptId, concept.topic_id, concept.order_index]
    );

    // 4. Cross-course links via knowledge graph entities
    let crossLinks: any[] = [];
    try {
      const kgResult = await fastify.pg.query(
        `SELECT DISTINCT c.id, c.title, r.relationship_type as relationship, co.title as course_title
         FROM kg_entities e1
         JOIN kg_relationships r ON (r.source_entity_id = e1.id OR r.target_entity_id = e1.id)
         JOIN kg_entities e2 ON (e2.id = CASE WHEN r.source_entity_id = e1.id THEN r.target_entity_id ELSE r.source_entity_id END)
         JOIN concepts c ON LOWER(c.title) LIKE '%' || LOWER(e2.name) || '%'
         JOIN topics t ON c.topic_id = t.id
         JOIN courses co ON t.course_id = co.id
         WHERE e1.source_id = $1
           AND c.id != $1
           AND t.course_id != $2
         LIMIT 5`,
        [conceptId, concept.course_id]
      );
      crossLinks = kgResult.rows;
    } catch {
      // KG tables may not exist or no data — that's fine
    }

    return {
      buildingOn: prereqResult.rows,
      leadsTo: leadsToResult.rows.filter((r: any) => r.id !== conceptId),
      crossLinks,
    };
  });
}
