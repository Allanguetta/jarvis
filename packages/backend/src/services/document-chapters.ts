import pg from 'pg';
import { v4 as uuid } from 'uuid';

/**
 * Smart chapter extraction from document text.
 * Detects headings, chapters, sections and splits text into structured chapters.
 */

export interface ExtractedChapter {
  title: string;
  content: string;
  order: number;
  pageEstimate?: number;
}

/**
 * Extract chapters/sections from document text using heading detection.
 */
export function extractChapters(fullText: string): ExtractedChapter[] {
  const lines = fullText.split('\n');
  const chapters: ExtractedChapter[] = [];

  // Patterns that indicate chapter/section breaks
  const chapterPatterns = [
    /^chapter\s+\d+/i,
    /^part\s+\d+/i,
    /^section\s+\d+/i,
    /^module\s+\d+/i,
    /^unit\s+\d+/i,
    /^lesson\s+\d+/i,
    /^\d+\.\s+[A-Z]/,           // "1. Introduction"
    /^\d+\.\d+\s+[A-Z]/,       // "1.1 Overview"
    /^[IVXLC]+\.\s+/,          // Roman numerals
    /^#{1,3}\s+/,               // Markdown headings
  ];

  // Heuristic: detect if lines are ALL-CAPS headings
  const isHeading = (line: string): boolean => {
    const trimmed = line.trim();
    if (trimmed.length < 3 || trimmed.length > 120) return false;
    if (chapterPatterns.some(p => p.test(trimmed))) return true;
    // ALL CAPS line that's short = likely heading
    if (trimmed === trimmed.toUpperCase() && trimmed.length < 80 && /[A-Z]/.test(trimmed)) return true;
    return false;
  };

  let currentTitle = '';
  let currentContent: string[] = [];
  let order = 0;

  for (const line of lines) {
    if (isHeading(line) && currentContent.length > 50) {
      // Save previous chapter if it has meaningful content
      if (currentTitle && currentContent.join('\n').trim().length > 200) {
        chapters.push({
          title: currentTitle.replace(/^#+\s*/, '').replace(/^\d+\.\d*\s*/, '').trim(),
          content: currentContent.join('\n').trim(),
          order: order++,
          pageEstimate: Math.ceil(currentContent.join('\n').length / 2500),
        });
      }
      currentTitle = line.trim();
      currentContent = [];
    } else {
      currentContent.push(line);
    }
  }

  // Don't forget the last chapter
  if (currentContent.join('\n').trim().length > 200) {
    chapters.push({
      title: currentTitle || `Section ${order + 1}`,
      content: currentContent.join('\n').trim(),
      order: order++,
      pageEstimate: Math.ceil(currentContent.join('\n').length / 2500),
    });
  }

  // If no chapters detected (unstructured text), split by size
  if (chapters.length <= 1 && fullText.length > 5000) {
    return splitBySize(fullText);
  }

  return chapters;
}

/**
 * Fallback: split unstructured text into ~3000 char chunks as pseudo-chapters.
 */
function splitBySize(text: string, chunkSize = 4000): ExtractedChapter[] {
  const chapters: ExtractedChapter[] = [];
  let start = 0;
  let order = 0;

  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);

    // Try to break at paragraph boundary
    if (end < text.length) {
      const lastParagraph = text.lastIndexOf('\n\n', end);
      if (lastParagraph > start + chunkSize / 2) {
        end = lastParagraph;
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 100) {
      // Extract first sentence as title
      const firstSentence = chunk.match(/^[^.!?\n]{10,80}[.!?]/)?.[0] || `Section ${order + 1}`;
      chapters.push({
        title: firstSentence.slice(0, 60),
        content: chunk,
        order: order++,
        pageEstimate: Math.ceil(chunk.length / 2500),
      });
    }

    start = end;
  }

  return chapters;
}

/**
 * Merge multiple documents' chapters into a unified ordered list.
 * Groups related chapters from different sources by topic similarity.
 */
export function mergeMultiSourceChapters(
  sources: Array<{ filename: string; chapters: ExtractedChapter[] }>,
): ExtractedChapter[] {
  if (sources.length === 0) return [];
  if (sources.length === 1) return sources[0].chapters;

  // For multi-source: interleave by order, prefixing source name
  const merged: ExtractedChapter[] = [];
  let order = 0;

  // First pass: use the first (primary) source's structure
  const primary = sources[0];
  for (const ch of primary.chapters) {
    merged.push({ ...ch, order: order++, title: ch.title });
  }

  // Second pass: append chapters from other sources that add new content
  for (let i = 1; i < sources.length; i++) {
    const src = sources[i];
    for (const ch of src.chapters) {
      merged.push({
        ...ch,
        order: order++,
        title: `${ch.title} (${src.filename})`,
      });
    }
  }

  return merged;
}

/**
 * Get all document chunks as text for a list of document IDs.
 */
export async function getDocumentTexts(
  pool: pg.Pool,
  documentIds: string[],
): Promise<Array<{ id: string; filename: string; text: string }>> {
  const results: Array<{ id: string; filename: string; text: string }> = [];

  for (const docId of documentIds) {
    const doc = await pool.query('SELECT filename FROM documents WHERE id = $1', [docId]);
    if (doc.rows.length === 0) continue;

    const chunks = await pool.query(
      'SELECT content FROM document_chunks WHERE document_id = $1 ORDER BY chunk_index',
      [docId],
    );
    const text = chunks.rows.map((r: any) => r.content).join('\n\n');
    results.push({ id: docId, filename: doc.rows[0].filename, text });
  }

  return results;
}
