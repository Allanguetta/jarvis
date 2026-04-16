import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const DraggableItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  imageUrl: z.string().url().optional(),
});

export const DropZoneSchema = z.object({
  id: z.string(),
  label: z.string(),
  /** Max items accepted; undefined = unlimited */
  capacity: z.number().int().positive().optional(),
  hint: z.string().optional(),
});

export const DragAndDropConfigSchema = z.object({
  mode: z.enum(['match', 'sequence', 'categorize', 'label']),
  items: z.array(DraggableItemSchema).min(2),
  zones: z.array(DropZoneSchema).min(1),
  /** Correct mapping: zoneId -> itemIds */
  correctMapping: z.record(z.string(), z.array(z.string())),
});

export const DragAndDropExerciseSchema = makeExerciseSchema(
  'drag-and-drop',
  DragAndDropConfigSchema,
);

export type DragAndDropConfig = z.infer<typeof DragAndDropConfigSchema>;
export type DragAndDropAnswer = { userMapping: Record<string, string[]> };
