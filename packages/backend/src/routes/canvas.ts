import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  getCanvas,
  getCanvasesForSession,
  updateNodePosition,
  addNodeToCanvas,
  deleteCanvas,
} from '../services/canvas.js';

export default async function canvasRoutes(fastify: FastifyInstance) {
  // Get canvas by ID
  fastify.get('/api/canvas/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const canvas = await getCanvas(fastify.pg, id, userId);
    if (!canvas) {
      return reply.status(404).send({ error: 'Canvas not found' });
    }
    return { canvas };
  });

  // Get canvases for a session
  fastify.get('/api/canvas/session/:sessionId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { sessionId } = request.params as { sessionId: string };

    const canvases = await getCanvasesForSession(fastify.pg, sessionId, userId);
    return { canvases };
  });

  // Update node position
  fastify.patch('/api/canvas/:id/nodes/:nodeId/position', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { nodeId } = request.params as { id: string; nodeId: string };
    const { x, y } = request.body as { x: number; y: number };

    await updateNodePosition(fastify.pg, nodeId, userId, x, y);
    return { success: true };
  });

  // Add node to canvas
  fastify.post('/api/canvas/:id/nodes', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };
    const nodeData = request.body as any;

    const node = await addNodeToCanvas(fastify.pg, id, userId, nodeData);
    return { node };
  });

  // Delete canvas
  fastify.delete('/api/canvas/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { id } = request.params as { id: string };

    const deleted = await deleteCanvas(fastify.pg, id, userId);
    if (!deleted) {
      return reply.status(404).send({ error: 'Canvas not found' });
    }
    return { success: true };
  });
}
