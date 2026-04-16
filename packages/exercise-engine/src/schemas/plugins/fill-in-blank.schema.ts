import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const BlankSchema = z.object({
  id: z.string(),
  acceptedAnswers: z.array(z.string()).min(1),
  caseSensitive: z.boolean().default(false),
  /** Optional regex pattern for advanced matching */
  regexPattern: z.string().optional(),
  hint: z.string().optional(),
  /** Auto-complete suggestions shown to the student */
  suggestions: z.array(z.string()).optional(),
});

export const FillInBlankConfigSchema = z.object({
  /** Template with {{blankId}} tokens, e.g. "Python uses {{b1}} for lists" */
  template: z.string().min(1),
  blanks: z.array(BlankSchema).min(1),
});

export const FillInBlankExerciseSchema = makeExerciseSchema(
  'fill-in-blank',
  FillInBlankConfigSchema,
);

export type FillInBlankConfig = z.infer<typeof FillInBlankConfigSchema>;
export type FillInBlankAnswer = { values: Record<string, string> };
