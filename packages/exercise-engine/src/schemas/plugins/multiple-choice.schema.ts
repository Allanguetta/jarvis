import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const MCOptionSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  imageUrl: z.string().url().optional(),
  explanation: z.string().optional(),
});

export const MultipleChoiceConfigSchema = z.object({
  options: z.array(MCOptionSchema).min(2),
  correctOptionIds: z.array(z.string()).min(1),
  allowMultiple: z.boolean().default(false),
  shuffleOptions: z.boolean().default(true),
});

export const MultipleChoiceExerciseSchema = makeExerciseSchema(
  'multiple-choice',
  MultipleChoiceConfigSchema,
);

export type MultipleChoiceConfig = z.infer<typeof MultipleChoiceConfigSchema>;
export type MultipleChoiceAnswer = { selectedOptionIds: string[] };
