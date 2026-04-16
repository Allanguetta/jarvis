import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const DiagramNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['start', 'end', 'process', 'decision', 'entity', 'state', 'component']),
  x: z.number().optional(),
  y: z.number().optional(),
});

export const DiagramEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  label: z.string().optional(),
});

export const DiagramStateSchema = z.object({
  nodes: z.array(DiagramNodeSchema),
  edges: z.array(DiagramEdgeSchema),
});

export const RequiredConnectionSchema = z.object({
  source: z.string(),
  target: z.string(),
  label: z.string().optional(),
});

export const DiagramBuilderConfigSchema = z.object({
  diagramType: z.enum(['flowchart', 'er', 'state-machine', 'class', 'circuit', 'custom']),
  prompt: z.string(),
  availableNodes: z.array(DiagramNodeSchema),
  requiredConnections: z.array(RequiredConnectionSchema),
  initialState: DiagramStateSchema.optional(),
});

export const DiagramBuilderExerciseSchema = makeExerciseSchema(
  'diagram-builder',
  DiagramBuilderConfigSchema,
);

export type DiagramBuilderConfig = z.infer<typeof DiagramBuilderConfigSchema>;
export type DiagramBuilderAnswer = z.infer<typeof DiagramStateSchema>;
