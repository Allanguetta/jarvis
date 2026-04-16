import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const RubricCriterionSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  maxPoints: z.number().int().min(1),
});

export const PeerReviewConfigSchema = z.object({
  /** The submission the student must review */
  submissionContent: z.string().min(1),
  submissionType: z.enum(['text', 'code', 'essay']),
  rubric: z.array(RubricCriterionSchema).min(1),
  minFeedbackWords: z.number().int().min(10).default(30),
  requireExamples: z.boolean().default(false),
  /** Optional calibration: expected score per criterion */
  calibrationScores: z.record(z.string(), z.number()).optional(),
});

export const PeerReviewExerciseSchema = makeExerciseSchema(
  'peer-review',
  PeerReviewConfigSchema,
);

export type PeerReviewConfig = z.infer<typeof PeerReviewConfigSchema>;
export type PeerReviewAnswer = {
  rubricScores: Record<string, number>;
  writtenFeedback: string;
};
