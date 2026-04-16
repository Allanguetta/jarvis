import dotenv from 'dotenv';
import { resolve } from 'path';

// Try loading .env from CWD first, then workspace root (../../.env from packages/backend/)
// override: true ensures .env values win over empty shell-level env vars
dotenv.config({ override: true });
dotenv.config({ path: resolve(process.cwd(), '..', '..', '.env'), override: true });

export interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  REDIS_URL: string;
  ANTHROPIC_API_KEY: string;
  TAVILY_API_KEY: string;

  CLERK_PUBLISHABLE_KEY: string;
  CLERK_SECRET_KEY: string;
  OPENAI_API_KEY: string;
  MEILISEARCH_URL: string;
  MEILISEARCH_API_KEY: string;
  FIRECRAWL_API_KEY: string;
  R2_ACCOUNT_ID: string;
  R2_ACCESS_KEY_ID: string;
  R2_SECRET_ACCESS_KEY: string;
  R2_BUCKET_NAME: string;
  R2_PUBLIC_URL: string;
  ADMIN_USER_IDS: string;
}

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

function optional(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const env: EnvConfig = {
  PORT: parseInt(optional('PORT', '3001'), 10),
  NODE_ENV: optional('NODE_ENV', 'development'),
  DATABASE_URL: required('DATABASE_URL'),
  REDIS_URL: optional('REDIS_URL', 'redis://localhost:6379'),
  ANTHROPIC_API_KEY: required('ANTHROPIC_API_KEY'),
  TAVILY_API_KEY: optional('TAVILY_API_KEY', ''),

  CLERK_PUBLISHABLE_KEY: optional('CLERK_PUBLISHABLE_KEY', ''),
  CLERK_SECRET_KEY: optional('CLERK_SECRET_KEY', ''),
  OPENAI_API_KEY: optional('OPENAI_API_KEY', ''),
  MEILISEARCH_URL: optional('MEILISEARCH_URL', 'http://localhost:7700'),
  MEILISEARCH_API_KEY: optional('MEILISEARCH_API_KEY', ''),
  FIRECRAWL_API_KEY: optional('FIRECRAWL_API_KEY', ''),
  R2_ACCOUNT_ID: optional('R2_ACCOUNT_ID', ''),
  R2_ACCESS_KEY_ID: optional('R2_ACCESS_KEY_ID', ''),
  R2_SECRET_ACCESS_KEY: optional('R2_SECRET_ACCESS_KEY', ''),
  R2_BUCKET_NAME: optional('R2_BUCKET_NAME', 'jarvis-files'),
  R2_PUBLIC_URL: optional('R2_PUBLIC_URL', ''),
  ADMIN_USER_IDS: optional('ADMIN_USER_IDS', ''),
};
