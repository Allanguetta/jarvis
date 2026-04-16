import pg from 'pg';
import { randomUUID } from 'crypto';
import type { CanvasData, CanvasNodeData, CanvasEdgeData } from '@jarvis/shared';

export async function createCanvas(
  pool: pg.Pool,
  userId: string,
  sessionId: string,
  canvasData: Omit<CanvasData, 'id'> & { id?: string },
): Promise<CanvasData> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const canvasId = canvasData.id || randomUUID();

    await client.query(
      `INSERT INTO canvases (id, user_id, session_id, title, description)
       VALUES ($1, $2, $3, $4, $5)`,
      [canvasId, userId, sessionId, canvasData.title, canvasData.description || null],
    );

    // Batch insert nodes
    for (const node of canvasData.nodes) {
      await client.query(
        `INSERT INTO canvas_nodes (id, canvas_id, user_id, node_type, label, content, width, height, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          node.id,
          canvasId,
          userId,
          node.nodeType,
          node.label,
          node.content,
          node.width || 250,
          node.height || 150,
          JSON.stringify(node.data || {}),
        ],
      );
    }

    // Batch insert edges
    for (const edge of canvasData.edges) {
      await client.query(
        `INSERT INTO canvas_edges (id, canvas_id, source_node_id, target_node_id, label, edge_type)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [edge.id, canvasId, edge.source, edge.target, edge.label || null, edge.edgeType || 'default'],
      );
    }

    await client.query('COMMIT');

    return { id: canvasId, ...canvasData };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getCanvas(
  pool: pg.Pool,
  canvasId: string,
  userId: string,
): Promise<CanvasData | null> {
  const canvasResult = await pool.query(
    `SELECT id, title, description FROM canvases WHERE id = $1 AND user_id = $2`,
    [canvasId, userId],
  );
  if (canvasResult.rows.length === 0) return null;

  const canvas = canvasResult.rows[0];

  const [nodesResult, edgesResult] = await Promise.all([
    pool.query(
      `SELECT id, node_type as "nodeType", label, content, width, height, data
       FROM canvas_nodes WHERE canvas_id = $1 ORDER BY created_at`,
      [canvasId],
    ),
    pool.query(
      `SELECT id, source_node_id as source, target_node_id as target, label, edge_type as "edgeType"
       FROM canvas_edges WHERE canvas_id = $1`,
      [canvasId],
    ),
  ]);

  return {
    id: canvas.id,
    title: canvas.title,
    description: canvas.description,
    nodes: nodesResult.rows,
    edges: edgesResult.rows,
  };
}

export async function getCanvasesForSession(
  pool: pg.Pool,
  sessionId: string,
  userId: string,
): Promise<CanvasData[]> {
  const canvasResult = await pool.query(
    `SELECT id FROM canvases WHERE session_id = $1 AND user_id = $2 ORDER BY created_at`,
    [sessionId, userId],
  );

  const canvases: CanvasData[] = [];
  for (const row of canvasResult.rows) {
    const canvas = await getCanvas(pool, row.id, userId);
    if (canvas) canvases.push(canvas);
  }
  return canvases;
}

export async function updateNodePosition(
  pool: pg.Pool,
  nodeId: string,
  userId: string,
  x: number,
  y: number,
): Promise<void> {
  await pool.query(
    `UPDATE canvas_nodes SET position_x = $1, position_y = $2, updated_at = NOW()
     WHERE id = $3 AND user_id = $4`,
    [x, y, nodeId, userId],
  );
}

export async function addNodeToCanvas(
  pool: pg.Pool,
  canvasId: string,
  userId: string,
  nodeData: CanvasNodeData,
): Promise<CanvasNodeData> {
  const nodeId = nodeData.id || randomUUID();
  await pool.query(
    `INSERT INTO canvas_nodes (id, canvas_id, user_id, node_type, label, content, width, height, data)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      nodeId,
      canvasId,
      userId,
      nodeData.nodeType,
      nodeData.label,
      nodeData.content,
      nodeData.width || 250,
      nodeData.height || 150,
      JSON.stringify(nodeData.data || {}),
    ],
  );
  return { ...nodeData, id: nodeId };
}

export async function deleteCanvas(
  pool: pg.Pool,
  canvasId: string,
  userId: string,
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM canvases WHERE id = $1 AND user_id = $2`,
    [canvasId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}
