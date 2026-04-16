import type { ZodSchema } from 'zod';
import type { ExerciseDefinition, ExerciseResult, HintContent, RunnerState } from './exercise.js';

export interface GraderOutput {
  /** 0–1 */
  rawScore: number;
  /** Human-readable feedback */
  feedback: string;
  /** Per-item breakdown for partial credit */
  breakdown?: Array<{ id: string; label: string; correct: boolean; points: number }>;
}

export interface RendererProps<TConfig, TAnswer> {
  definition: ExerciseDefinition<TConfig>;
  state: RunnerState<TAnswer>;
  onAnswerChange: (answer: TAnswer) => void;
  onSubmit: () => void;
  /** Called when the user requests the next hint */
  onRequestHint: () => void;
  isReadOnly: boolean;
}

/**
 * The contract every exercise plugin must satisfy.
 * Register instances via plugin-registry.ts.
 */
export interface ExercisePlugin<TConfig = unknown, TAnswer = unknown> {
  type: string;
  /** Display name shown in UI */
  displayName: string;
  /** Short description for type selector */
  description: string;
  /** Validates the exercise definition's config shape */
  schema: ZodSchema<ExerciseDefinition<TConfig>>;
  /** React component that renders the exercise */
  Renderer: React.FC<RendererProps<TConfig, TAnswer>>;
  /**
   * Pure function: given config + answer, returns correctness data.
   * No scoring policy here — that lives in ScoringEngine.
   */
  grader: (config: TConfig, answer: TAnswer) => GraderOutput;
  /**
   * Optional hint generator. Falls back to static hints from the definition.
   * hintsUsed is the number already consumed (0-based next index).
   */
  generateHint?: (config: TConfig, hintsUsed: number) => HintContent | null;
  /** Sample exercise definitions for demo/testing */
  samples: Array<ExerciseDefinition<TConfig>>;
}
