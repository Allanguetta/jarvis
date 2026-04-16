import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { streamStudyChat } from '../services/study-chat.js';


export default async function studyChatRoutes(fastify: FastifyInstance) {
  // SSE streaming chat about course material
  fastify.post('/api/study/chat', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { courseId, message, history } = request.body as {
      courseId: string;
      message: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const sendEvent = (type: string, data: any) => {
      reply.raw.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    };

    try {
      const stream = streamStudyChat(
        fastify.pg, fastify, userId, courseId, message, history || []
      );

      for await (const event of stream) {
        sendEvent(event.type, event.data);
      }
    } catch (err) {
      sendEvent('error', { error: String(err) });
    }

    reply.raw.end();
  });

}
