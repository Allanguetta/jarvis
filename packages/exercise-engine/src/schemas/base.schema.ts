import { z } from 'zod';

export const HintContentSchema = z.object({
  level: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  text: z.string().min(1),
  latex: z.string().optional(),
});

export const MultiAttemptConfigSchema = z.object({
  maxAttempts: z.number().int().min(1).max(10),
  hintSchedule: z.array(z.union([z.literal(0), z.literal(1), z.literal(2)])),
  penaltyPerAttempt: z.number().min(0).max(1),
});

export const ExerciseMetadataSchema = z.object({
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  estimatedMinutes: z.number().int().min(1),
  topics: z.array(z.string()),
  prerequisites: z.array(z.string()),
});

export const ScoringConfigSchema = z.object({
  strategy: z.enum(['binary', 'partial', 'rubric']),
  maxScore: z.number().positive(),
  passingThreshold: z.number().min(0).max(1),
  penaltyPerHint: z.number().min(0).max(1),
  penaltyPerAttempt: z.number().min(0).max(1),
});

/** Creates a typed ExerciseDefinition schema for a given config schema */
export function makeExerciseSchema<TConfig extends z.ZodTypeAny>(
  type: string,
  configSchema: TConfig,
) {
  return z.object({
    id: z.string().uuid(),
    type: z.literal(type),
    title: z.string().min(1),
    instructions: z.string().min(1),
    config: configSchema,
    hints: z.array(HintContentSchema),
    multiAttempt: MultiAttemptConfigSchema,
    metadata: ExerciseMetadataSchema,
    feedbackTemplates: z.record(z.string()).optional(),
  });
}

export type BaseExerciseSchema = ReturnType<typeof makeExerciseSchema>;
