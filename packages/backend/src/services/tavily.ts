import { env } from '../config/env.js';

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export async function webSearch(
  query: string,
  opts?: { maxResults?: number },
): Promise<TavilyResult[]> {
  if (!env.TAVILY_API_KEY) return [];

  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: env.TAVILY_API_KEY,
        query,
        max_results: opts?.maxResults ?? 5,
        include_answer: false,
      }),
    });

    if (!response.ok) return [];

    const data = await response.json();
    return (data.results || []).map((r: any) => ({
      title: r.title || '',
      url: r.url || '',
      content: r.content || '',
      score: r.score || 0,
    }));
  } catch {
    return [];
  }
}
