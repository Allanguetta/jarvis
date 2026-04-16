import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, DEFAULTS, JARVIS_SYSTEM_PROMPT } from '@jarvis/shared';
import { env } from '../config/env.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export interface GenerateOptions {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  systemPrompt?: string;
  maxTokens?: number;
}

export async function generateResponse(opts: GenerateOptions): Promise<string> {
  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: opts.maxTokens ?? DEFAULTS.maxTokens,
    system: opts.systemPrompt ?? JARVIS_SYSTEM_PROMPT,
    messages: opts.messages,
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  return textBlock?.text ?? '';
}

export interface StreamOptions {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  systemPrompt?: string;
  maxTokens?: number;
}

export function streamResponse(opts: StreamOptions) {
  return client.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: opts.maxTokens ?? DEFAULTS.maxTokens,
    system: opts.systemPrompt ?? JARVIS_SYSTEM_PROMPT,
    messages: opts.messages,
  });
}

export { client as anthropicClient };
