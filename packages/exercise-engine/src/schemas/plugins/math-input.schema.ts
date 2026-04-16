import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const MathInputConfigSchema = z.object({
  /** Problem statement as LaTeX */
  problemLatex: z.string().min(1),
  /** Correct answer as LaTeX (canonical form) */
  expectedLatex: z.string().min(1),
  /** Numeric tolerance for evaluation-based comparison */
  tolerance: z.number().min(0).default(1e-6),
  /** Accept mathematically equivalent but syntactically different forms */
  allowEquivalentForms: z.boolean().default(true),
  /** Accepted alternative correct answers */
  alternativeAnswers: z.array(z.string()).optional(),
  inputMode: z.enum(['latex', 'guided']).default('latex'),
});

export const MathInputExerciseSchema = makeExerciseSchema(
  'math-input',
  MathInputConfigSchema,
);

export type MathInputConfig = z.infer<typeof MathInputConfigSchema>;
export type MathInputAnswer = { latex: string };
