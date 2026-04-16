import { FastifyInstance } from 'fastify';
import {
  createDocument,
  parseAndIndexDocument,
  saveDocumentToStorage,
  searchDocumentChunks,
  getUserDocuments,
  deleteDocument,
} from '../services/documents.js';

export default async function documentRoutes(fastify: FastifyInstance) {
  // Upload a document (multipart)
  fastify.post('/api/documents/upload', async (request, reply) => {
    const userId = request.userId!;

    const file = await request.file();
    if (!file) {
      return reply.status(400).send({ error: 'No file uploaded' });
    }

    const buffer = await file.toBuffer();
    const mimeType = file.mimetype;
    const filename = file.filename;

    // Validate mime type
    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'text/csv',
    ];
    if (!allowedTypes.includes(mimeType)) {
      return reply.status(400).send({
        error: `Unsupported file type: ${mimeType}. Allowed: ${allowedTypes.join(', ')}`,
      });
    }

    // Create document record
    const doc = await createDocument(fastify.pg, {
      userId,
      filename,
      mimeType,
      fileSizeBytes: buffer.length,
    });

    // Save to storage (R2 or local disk) for later processing
    let filePath: string | undefined;
    try {
      filePath = await saveDocumentToStorage(doc.id, filename, buffer, mimeType, fastify.storage);
    } catch (err) {
      fastify.log.warn(err, `Failed to save document to storage: ${doc.id}`);
    }

    // Parse and index in the background (fire-and-forget)
    parseAndIndexDocument(fastify.pg, fastify, doc.id, userId, buffer, mimeType, filePath).catch((err) => {
      fastify.log.error(err, `Failed to index document ${doc.id}`);
    });

    return { document: doc };
  });

  // List user's documents
  fastify.get('/api/documents', async (request) => {
    const userId = request.userId!;
    const documents = await getUserDocuments(fastify.pg, userId);
    return { documents };
  });

  // Search document chunks
  fastify.post<{
    Body: { query: string; limit?: number; documentId?: string };
  }>('/api/documents/search', async (request, reply) => {
    const userId = request.userId!;
    const { query, limit, documentId } = request.body;

    if (!query?.trim()) {
      return reply.status(400).send({ error: 'Query is required' });
    }

    const chunks = await searchDocumentChunks(fastify.pg, fastify, {
      userId,
      query,
      limit,
      documentId,
    });

    return { chunks };
  });

  // Delete a document
  fastify.delete<{ Params: { id: string } }>('/api/documents/:id', async (request, reply) => {
    const userId = request.userId!;
    const deleted = await deleteDocument(fastify.pg, request.params.id, userId);

    if (!deleted) {
      return reply.status(404).send({ error: 'Document not found' });
    }
    return { success: true };
  });
}
