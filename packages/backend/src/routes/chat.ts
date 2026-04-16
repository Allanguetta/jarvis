import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { chatStream } from '../services/chat-engine.js';

export default async function chatRoutes(fastify: FastifyInstance) {
  fastify.post('/api/chat', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { sessionId, message, history } = request.body as {
      sessionId?: string;
      message: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    const origin = request.headers.origin || '';
    const allowedOrigins = ['http://localhost:3000', 'http://127.0.0.1:3000'];
    const corsOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Credentials': 'true',
    });

    const sendEvent = (type: string, data: any) => {
      reply.raw.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    };

    try {
      const stream = chatStream(
        fastify.pg,
        fastify,
        userId,
        message,
        sessionId,
        history,
      );

      for await (const event of stream) {
        sendEvent(event.type, event.data);
      }
    } catch (err: any) {
      fastify.log.error({ err: err?.message || err, stack: err?.stack }, 'Chat stream error');
      sendEvent('error', { error: String(err?.message || err) });
    }

    reply.raw.end();
  });
}
