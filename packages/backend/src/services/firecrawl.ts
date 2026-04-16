import { env } from '../config/env.js';
import type { FastifyInstance } from 'fastify';

let firecrawlClient: any = null;

function getClient() {
  if (!env.FIRECRAWL_API_KEY) return null;
  if (!firecrawlClient) {
    const { default: FirecrawlApp } = require('@mendable/firecrawl-js');
    firecrawlClient = new FirecrawlApp({ apiKey: env.FIRECRAWL_API_KEY });
  }
  return firecrawlClient;
}

export interface ScrapeResult {
  success: boolean;
  markdown?: string;
  metadata?: Record<string, unknown>;
  error?: string;
}

export interface CrawlResult {
  success: boolean;
  pages?: Array<{ url: string; markdown: string; title?: string }>;
  error?: string;
}

const MAX_SCRAPE_CHARS = 15000;
const MAX_CRAWL_PAGE_CHARS = 5000;

export async function scrapeUrl(fastify: FastifyInstance, url: string): Promise<ScrapeResult> {
  const client = getClient();
  if (!client) {
    return { success: false, error: 'Firecrawl not configured' };
  }

  try {
    const result = await client.scrapeUrl(url, { formats: ['markdown'] });

    if (!result.success) {
      return { success: false, error: result.error ?? 'Scrape failed' };
    }

    const markdown = (result.markdown ?? '').slice(0, MAX_SCRAPE_CHARS);
    return {
      success: true,
      markdown,
      metadata: {
        title: result.metadata?.title,
        sourceURL: result.metadata?.sourceURL ?? url,
        statusCode: result.metadata?.statusCode,
      },
    };
  } catch (err: any) {
    fastify.log.error(err, `Firecrawl scrape failed: ${url}`);
    return { success: false, error: err.message ?? 'Scrape failed' };
  }
}

export async function crawlUrl(
  fastify: FastifyInstance,
  url: string,
  opts: { limit?: number; maxDepth?: number } = {},
): Promise<CrawlResult> {
  const client = getClient();
  if (!client) {
    return { success: false, error: 'Firecrawl not configured' };
  }

  const limit = Math.min(opts.limit ?? 10, 25);
  const maxDepth = Math.min(opts.maxDepth ?? 2, 3);

  try {
    const result = await client.crawlUrl(url, {
      limit,
      maxDepth,
      scrapeOptions: { formats: ['markdown'] },
    });

    if (!result.success) {
      return { success: false, error: result.error ?? 'Crawl failed' };
    }

    const pages = (result.data ?? []).map((page: any) => ({
      url: page.metadata?.sourceURL ?? page.url ?? url,
      title: page.metadata?.title ?? '',
      markdown: (page.markdown ?? '').slice(0, MAX_CRAWL_PAGE_CHARS),
    }));

    return { success: true, pages };
  } catch (err: any) {
    fastify.log.error(err, `Firecrawl crawl failed: ${url}`);
    return { success: false, error: err.message ?? 'Crawl failed' };
  }
}
