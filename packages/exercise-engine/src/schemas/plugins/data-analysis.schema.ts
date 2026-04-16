import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const DataColumnSchema = z.object({
  name: z.string(),
  type: z.enum(['number', 'string', 'date', 'boolean']),
  description: z.string().optional(),
});

export const DatasetSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  columns: z.array(DataColumnSchema),
  /** CSV or JSON string of the actual data */
  data: z.string(),
  format: z.enum(['csv', 'json']),
});

export const DataQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  expectedInsight: z.string(),
  /** Keywords the answer should contain */
  requiredKeywords: z.array(z.string()).optional(),
});

export const DataAnalysisConfigSchema = z.object({
  dataset: DatasetSchema,
  questions: z.array(DataQuestionSchema).min(1),
  availableChartTypes: z.array(z.enum(['bar', 'line', 'scatter', 'pie', 'histogram', 'heatmap'])),
});

export const DataAnalysisExerciseSchema = makeExerciseSchema(
  'data-analysis',
  DataAnalysisConfigSchema,
);

export type DataAnalysisConfig = z.infer<typeof DataAnalysisConfigSchema>;
export type DataAnalysisAnswer = {
  questionAnswers: Record<string, string>;
  charts: Array<{ type: string; xAxis: string; yAxis: string; title: string }>;
};
