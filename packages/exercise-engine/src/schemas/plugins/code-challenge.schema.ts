import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const TestCaseSchema = z.object({
  id: z.string(),
  description: z.string(),
  input: z.string(),
  expectedOutput: z.string(),
  isHidden: z.boolean().default(false),
});

export const CodeChallengeConfigSchema = z.object({
  language: z.enum(['javascript', 'python']),
  starterCode: z.string(),
  testCases: z.array(TestCaseSchema).min(1),
  timeoutMs: z.number().int().min(100).max(10000).default(3000),
  solutionCode: z.string().optional(),
  /** Topics the solution demonstrates */
  concepts: z.array(z.string()).optional(),
});

export const CodeChallengeExerciseSchema = makeExerciseSchema(
  'code-challenge',
  CodeChallengeConfigSchema,
);

export type CodeChallengeConfig = z.infer<typeof CodeChallengeConfigSchema>;
export type CodeChallengeAnswer = { code: string };
export type TestCaseResult = { id: string; passed: boolean; actualOutput: string; error?: string };
