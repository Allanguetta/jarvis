import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const SimParameterSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional(),
  type: z.enum(['number', 'boolean', 'select']),
  defaultValue: z.union([z.number(), z.boolean(), z.string()]),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  options: z.array(z.string()).optional(),
});

export const SimulationConfigSchema = z.object({
  simulationType: z.enum(['physics', 'ecology', 'algorithm', 'economics', 'custom']),
  description: z.string(),
  parameters: z.array(SimParameterSchema),
  stepLimit: z.number().int().min(1).default(100),
  targetDescription: z.string(),
  /** JSON schema of the target condition to reach */
  targetCondition: z.record(z.string(), z.unknown()),
  /** Questions to answer after running the simulation */
  reflectionQuestions: z.array(
    z.object({
      id: z.string(),
      question: z.string(),
      expectedAnswer: z.string(),
    }),
  ),
});

export const SimulationExerciseSchema = makeExerciseSchema(
  'simulation',
  SimulationConfigSchema,
);

export type SimulationConfig = z.infer<typeof SimulationConfigSchema>;
export type SimulationAnswer = {
  parameterValues: Record<string, number | boolean | string>;
  reflectionAnswers: Record<string, string>;
  stepsRun: number;
};
