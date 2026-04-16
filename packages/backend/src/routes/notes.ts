import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  generateMagicNote,
  getMagicNote,
  getUserNotes,
  updateMagicNote,
  searchNotes,
  flagNotesForSpacedReview,
} from '../services/note-generator.js';


export default async function notesRoutes(fastify: FastifyInstance) {
  // Generate note for a completed lesson
  fastify.post('/api/notes/generate/:lessonId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { lessonId } = request.params as { lessonId: string };

    try {
      const note = await generateMagicNote(fastify.pg, userId, lessonId);
      return note;
    } catch (err) {
      fastify.log.error(err, 'Failed to generate magic note');
      return reply.code(500).send({ error: 'Failed to generate note' });
    }
  });

  // Get all notes for the current user (optionally filtered by course)
  fastify.get('/api/notes', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { courseId } = request.query as { courseId?: string };

    await flagNotesForSpacedReview(fastify.pg, userId);
    const notes = await getUserNotes(fastify.pg, userId, courseId);
    return notes;
  });

  // Get note for a specific lesson/concept
  fastify.get('/api/notes/lesson/:lessonId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { lessonId } = request.params as { lessonId: string };

    const note = await getMagicNote(fastify.pg, userId, lessonId);
    if (!note) return reply.code(404).send({ error: 'Note not found' });
    return note;
  });

  // Full-text search across notes
  fastify.get('/api/notes/search', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { q } = request.query as { q?: string };

    if (!q || q.trim().length < 2) return [];
    const notes = await searchNotes(fastify.pg, userId, q.trim());
    return notes;
  });

  // Update note (annotations, review flag)
  fastify.patch('/api/notes/:noteId', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { noteId } = request.params as { noteId: string };
    const { annotations, review_flagged } = request.body as {
      annotations?: string;
      review_flagged?: boolean;
    };

    const updated = await updateMagicNote(fastify.pg, noteId, userId, { annotations, review_flagged });
    if (!updated) return reply.code(404).send({ error: 'Note not found' });
    return updated;
  });

  // Export note as markdown
  fastify.get('/api/notes/:noteId/export', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.userId!;
    const { noteId } = request.params as { noteId: string };

    const noteRow = await fastify.pg.query(
      `SELECT n.*, c.title as concept_title, co.title as course_title, t.title as topic_title
       FROM magic_notes n
       JOIN concepts c ON n.concept_id = c.id
       JOIN courses co ON n.course_id = co.id
       JOIN topics t ON c.topic_id = t.id
       WHERE n.id = $1 AND n.user_id = $2`,
      [noteId, userId]
    );
    if (noteRow.rows.length === 0) return reply.code(404).send({ error: 'Note not found' });

    const n = noteRow.rows[0];
    const keyPoints: string[] = typeof n.key_points === 'string' ? JSON.parse(n.key_points) : (n.key_points || []);
    const definitions: any[] = typeof n.definitions === 'string' ? JSON.parse(n.definitions) : (n.definitions || []);
    const formulas: any[] = typeof n.formulas === 'string' ? JSON.parse(n.formulas) : (n.formulas || []);

    const markdown = [
      `# ${n.title}`,
      `> Course: ${n.course_title} · Topic: ${n.topic_title}`,
      `> Generated: ${new Date(n.generated_at).toLocaleDateString()}`,
      '',
      '## Summary',
      n.summary,
      '',
      '## Key Points',
      ...keyPoints.map((p: string) => `- ${p}`),
      '',
      ...(definitions.length > 0 ? [
        '## Definitions',
        ...definitions.map((d: any) => `**${d.term}**: ${d.definition}`),
        '',
      ] : []),
      ...(formulas.length > 0 ? [
        '## Formulas',
        ...formulas.map((f: any) => `**${f.name}**: \`${f.formula}\`${f.description ? ` — ${f.description}` : ''}`),
        '',
      ] : []),
      n.cheat_sheet || '',
      '',
      ...(n.annotations ? ['## My Notes', n.annotations, ''] : []),
    ].join('\n');

    reply.header('Content-Type', 'text/markdown');
    reply.header('Content-Disposition', `attachment; filename="${n.title.replace(/[^a-z0-9]/gi, '_')}.md"`);
    return reply.send(markdown);
  });
}
