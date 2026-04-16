export type AnalyticsEventType =
  | 'exercise_started'
  | 'attempt_submitted'
  | 'hint_requested'
  | 'exercise_completed'
  | 'session_ended';

interface BaseEvent {
  sessionId: string;
  exerciseId: string;
  exerciseType: string;
  occurredAt: number; // epoch ms
}

export interface ExerciseStartedEvent extends BaseEvent {
  type: 'exercise_started';
}

export interface AttemptSubmittedEvent extends BaseEvent {
  type: 'attempt_submitted';
  attemptNumber: number;
  score: number;
  passed: boolean;
  timeTakenMs: number;
}

export interface HintRequestedEvent extends BaseEvent {
  type: 'hint_requested';
  hintLevel: number;
  hintsUsedTotal: number;
}

export interface ExerciseCompletedEvent extends BaseEvent {
  type: 'exercise_completed';
  finalScore: number;
  totalAttempts: number;
  totalHintsUsed: number;
  totalTimeMs: number;
  passed: boolean;
}

export interface SessionEndedEvent {
  type: 'session_ended';
  sessionId: string;
  occurredAt: number;
  exercisesCompleted: number;
  aggregateScore: number;
}

export type AnalyticsEvent =
  | ExerciseStartedEvent
  | AttemptSubmittedEvent
  | HintRequestedEvent
  | ExerciseCompletedEvent
  | SessionEndedEvent;

/** Metric summary exportable for the adaptive difficulty system */
export interface ExerciseMetrics {
  exerciseId: string;
  exerciseType: string;
  totalAttempts: number;
  passRate: number;
  avgScore: number;
  avgTimeMs: number;
  avgHintsUsed: number;
  commonWrongAnswers: Array<{ answer: string; count: number }>;
}
