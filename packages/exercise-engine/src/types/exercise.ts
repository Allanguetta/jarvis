// Core domain types shared across the engine and all plugins.

export type ExerciseType =
  | 'multiple-choice'
  | 'drag-and-drop'
  | 'fill-in-blank'
  | 'code-challenge'
  | 'math-input'
  | 'diagram-builder'
  | 'peer-review'
  | 'interactive-proof'
  | 'data-analysis'
  | 'simulation';

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type ExerciseState = 'idle' | 'active' | 'submitted' | 'complete';

export type HintLevel = 0 | 1 | 2; // 0=nudge, 1=approach, 2=near-solution

export interface HintContent {
  level: HintLevel;
  text: string;
  /** Optional LaTeX for math hints */
  latex?: string;
}

export interface MultiAttemptConfig {
  maxAttempts: number;
  /** Array of hint levels to unlock after each failed attempt index */
  hintSchedule: HintLevel[];
  /** Score multiplier reduction per attempt (0–1) */
  penaltyPerAttempt: number;
}

export interface ExerciseMetadata {
  difficulty: Difficulty;
  estimatedMinutes: number;
  topics: string[];
  prerequisites: string[];
}

/** Base definition shared by all exercise types. TConfig is plugin-specific. */
export interface ExerciseDefinition<TConfig = unknown> {
  id: string;
  type: ExerciseType;
  title: string;
  instructions: string;
  config: TConfig;
  hints: HintContent[];
  multiAttempt: MultiAttemptConfig;
  metadata: ExerciseMetadata;
  /** Per-answer feedback keyed by answer identifier */
  feedbackTemplates?: Record<string, string>;
}

/** A single user attempt on an exercise */
export interface ExerciseAttempt<TAnswer = unknown> {
  id: string;
  exerciseId: string;
  sessionId: string;
  answer: TAnswer;
  hintsUsed: number;
  startedAt: number; // epoch ms
  submittedAt: number;
  timeTakenMs: number;
}

/** The result of grading an attempt */
export interface ExerciseResult {
  attemptId: string;
  exerciseId: string;
  passed: boolean;
  rawScore: number; // 0–1
  finalScore: number; // after penalties
  maxScore: number;
  feedback: string;
  /** Per-item correctness for partial credit display */
  breakdown?: Array<{ id: string; label: string; correct: boolean; points: number }>;
}

/** Live state managed by ExerciseRunner */
export interface RunnerState<TAnswer = unknown> {
  exerciseState: ExerciseState;
  currentAnswer: TAnswer | null;
  attemptsUsed: number;
  hintsUsed: number;
  hintsRevealed: HintContent[];
  lastResult: ExerciseResult | null;
  elapsedMs: number;
  sessionId: string;
}
