export type ScoringStrategy = 'binary' | 'partial' | 'rubric';

export interface ScoringConfig {
  strategy: ScoringStrategy;
  maxScore: number;
  passingThreshold: number; // 0–1 fraction of maxScore
  penaltyPerHint: number; // deducted from raw score per hint used
  penaltyPerAttempt: number; // deducted from raw score per attempt beyond first
}

export interface RubricCriterion {
  id: string;
  label: string;
  maxPoints: number;
  description: string;
}

export interface ScoreBreakdown {
  rawScore: number;
  hintPenalty: number;
  attemptPenalty: number;
  finalScore: number;
  maxScore: number;
  passed: boolean;
  percentageScore: number;
}
