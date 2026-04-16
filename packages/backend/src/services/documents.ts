import pg from 'pg';
import { FastifyInstance } from 'fastify';
import { v4 as uuid } from 'uuid';
import { writeFile, mkdir } from 'fs/promises';
import { resolve } from 'path';
import { generateEmbeddings, toPgVector } from './embeddings.js';
import type { StorageService } from './storage.js';

export interface DocumentRow {
  id: string;
  user_id: string;
  filename: string;
  mime_type: string;
  file_size_bytes: number;
  chunk_count: number;
  status: string;
  error_message: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DocumentChunkRow {
  id: string;
  document_id: string;
  user_id: string;
  chunk_index: number;
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
  similarity?: number;
}

/**
 * Create a document record with status='processing'.
 */
export async function createDocument(
  pool: pg.Pool,
  input: { userId: string; filename: string; mimeType: string; fileSizeBytes: number },
): Promise<DocumentRow> {
  const id = uuid();
  const result = await pool.query(
    `INSERT INTO documents (id, user_id, filename, mime_type, file_size_bytes, status)
     VALUES ($1, $2, $3, $4, $5, 'processing')
     RETURNING *`,
    [id, input.userId, input.filename, input.mimeType, input.fileSizeBytes],
  );
  return result.rows[0];
}

/**
 * Split text into chunks with overlap, respecting sentence boundaries.
 */
function chunkText(text: string, chunkSize = 1000, overlap = 200): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);

    // Try to break at sentence boundary
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);
      if (breakPoint > start + chunkSize / 2) {
        end = breakPoint + 1;
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    start = end - overlap;
    if (start >= text.length) break;
    // Avoid infinite loop
    if (end === start + overlap) {
      start = end;
    }
  }

  return chunks;
}

/**
 * Extract text from buffer based on mime type.
 */
async function extractText(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'application/pdf') {
    // Use pdfjs-dist legacy build for Node.js — pdf-parse ESM import hangs in tsx
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const doc = await loadingTask.promise;
    const pages: string[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item: any) => ('str' in item ? item.str : ''))
        .join(' ');
      pages.push(text);
    }

    doc.destroy();
    return pages.join('\n\n');
  }

  // text/plain, text/markdown, etc.
  return buffer.toString('utf-8');
}

/**
 * Save uploaded document to storage (R2 or local disk).
 */
export async function saveDocumentToStorage(
  docId: string,
  filename: string,
  buffer: Buffer,
  mimeType: string,
  storage?: StorageService,
): Promise<string> {
  const ext = filename.includes('.') ? filename.slice(filename.lastIndexOf('.')) : '';
  const key = `documents/${docId}/${docId}${ext}`;

  if (storage) {
    return storage.upload(key, buffer, mimeType);
  }

  // Fallback to direct disk write
  const uploadDir = resolve(process.cwd(), 'uploads');
  await mkdir(uploadDir, { recursive: true });
  const filePath = resolve(uploadDir, `${docId}${ext}`);
  await writeFile(filePath, buffer);
  return filePath;
}

/** @deprecated Use saveDocumentToStorage instead */
export const saveDocumentToDisk = saveDocumentToStorage;

/**
 * Parse document buffer, chunk, embed, and store chunks.
 */
export async function parseAndIndexDocument(
  pool: pg.Pool,
  fastify: FastifyInstance,
  docId: string,
  userId: string,
  buffer: Buffer,
  mimeType: string,
  filePath?: string,
): Promise<void> {
  try {
    // Extract text
    const text = await extractText(buffer, mimeType);
    if (!text.trim()) {
      await pool.query(
        `UPDATE documents SET status = 'error', error_message = 'No text content found' WHERE id = $1`,
        [docId],
      );
      return;
    }

    // Chunk text
    const chunks = chunkText(text);

    // Batch embed
    const embeddings = await generateEmbeddings(
      chunks,
      fastify,
    );

    // Insert chunks
    for (let i = 0; i < chunks.length; i++) {
      const chunkId = uuid();
      const embedding = embeddings[i];

      await pool.query(
        `INSERT INTO document_chunks (id, document_id, user_id, chunk_index, content, embedding, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          chunkId,
          docId,
          userId,
          i,
          chunks[i],
          embedding ? toPgVector(embedding) : null,
          JSON.stringify({ charStart: 0, charEnd: chunks[i].length }),
        ],
      );

      // Index in Meilisearch (best-effort)
      try {
        if (fastify.meili) {
          await fastify.meili.index('documents').addDocuments([{
            id: chunkId,
            userId,
            documentId: docId,
            content: chunks[i],
            filename: '', // Could be enhanced
          }]);
        }
      } catch {
        // Non-blocking
      }
    }

    // Update document status (include filePath in metadata if available)
    const metadataUpdate = filePath ? JSON.stringify({ filePath }) : '{}';
    await pool.query(
      `UPDATE documents SET status = 'ready', chunk_count = $2, metadata = metadata || $3::jsonb WHERE id = $1`,
      [docId, chunks.length, metadataUpdate],
    );
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    fastify.log.error(err, 'Failed to parse document');
    await pool.query(
      `UPDATE documents SET status = 'error', error_message = $2 WHERE id = $1`,
      [docId, errorMessage],
    );
  }
}

/**
 * Search document chunks by vector similarity.
 */
export async function searchDocumentChunks(
  pool: pg.Pool,
  fastify: FastifyInstance,
  input: { userId: string; query: string; limit?: number; documentId?: string },
): Promise<DocumentChunkRow[]> {
  const limit = input.limit ?? 10;
  const { generateEmbedding } = await import('./embeddings.js');
  const embedding = await generateEmbedding(input.query, fastify);

  // Run Meilisearch full-text search in parallel (best-effort)
  const meiliPromise: Promise<DocumentChunkRow[]> = (async () => {
    try {
      if (!fastify.meili) return [];
      const filter = input.documentId
        ? `userId = "${input.userId}" AND documentId = "${input.documentId}"`
        : `userId = "${input.userId}"`;
      const meiliResult = await fastify.meili.index('documents').search(input.query, { filter, limit });
      return meiliResult.hits.map((hit: any) => ({
        id: hit.id,
        document_id: hit.documentId,
        user_id: hit.userId,
        chunk_index: 0,
        content: hit.content,
        metadata: {},
        created_at: '',
      }));
    } catch {
      return [];
    }
  })();

  if (embedding) {
    const docFilter = input.documentId ? 'AND document_id = $4' : '';
    const params: unknown[] = [input.userId, toPgVector(embedding), limit];
    if (input.documentId) params.push(input.documentId);

    const [vectorResult, meiliRows] = await Promise.all([
      pool.query(
        `SELECT *, 1 - (embedding <=> $2::vector) AS similarity
         FROM document_chunks
         WHERE user_id = $1
           AND embedding IS NOT NULL
           ${docFilter}
         ORDER BY embedding <=> $2::vector
         LIMIT $3`,
        params,
      ),
      meiliPromise,
    ]);

    // Merge and deduplicate
    const seenIds = new Set(vectorResult.rows.map((r: DocumentChunkRow) => r.id));
    const merged = [...vectorResult.rows];
    for (const mr of meiliRows) {
      if (!seenIds.has(mr.id)) {
        merged.push(mr);
        seenIds.add(mr.id);
      }
    }
    return merged.slice(0, limit);
  }

  // Fallback: text search + Meilisearch
  const words = input.query.split(/\s+/).filter(Boolean).slice(0, 5);
  const meiliRows = await meiliPromise;

  if (words.length === 0) return meiliRows.slice(0, limit);

  const conditions = words.map((_, i) => `content ILIKE $${i + 2}`);
  const params: unknown[] = [input.userId, ...words.map(w => `%${w}%`)];

  const result = await pool.query(
    `SELECT * FROM document_chunks
     WHERE user_id = $1 AND (${conditions.join(' OR ')})
     ORDER BY created_at DESC
     LIMIT ${limit}`,
    params,
  );

  const seenIds = new Set(result.rows.map((r: DocumentChunkRow) => r.id));
  const merged = [...result.rows];
  for (const mr of meiliRows) {
    if (!seenIds.has(mr.id)) {
      merged.push(mr);
      seenIds.add(mr.id);
    }
  }
  return merged.slice(0, limit);
}

/**
 * List user's documents.
 */
export async function getUserDocuments(
  pool: pg.Pool,
  userId: string,
): Promise<DocumentRow[]> {
  const result = await pool.query(
    `SELECT * FROM documents WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows;
}

/**
 * Delete a document and its chunks (CASCADE).
 */
export async function deleteDocument(
  pool: pg.Pool,
  docId: string,
  userId: string,
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM documents WHERE id = $1 AND user_id = $2`,
    [docId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}
