import type { GraderOutput } from '../types/plugin.js';
import type { ScoreBreakdown, ScoringConfig } from '../types/scoring.js';

const DEFAULT_SCORING: ScoringConfig = {
  strategy: 'partial',
  maxScore: 100,
  passingThreshold: 0.7,
  penaltyPerHint: 0.05,
  penaltyPerAttempt: 0.1,
};

/**
 * Pure scoring engine. Takes raw grader output and applies the exercise's
 * scoring policy to produce a final numeric score with a full breakdown.
 */
export function gradeAttempt(
  graderOutput: GraderOutput,
  hintsUsed: number,
  attemptsUsed: number,
  scoringConfig: Partial<ScoringConfig> = {},
): ScoreBreakdown {
  const config: ScoringConfig = { ...DEFAULT_SCORING, ...scoringConfig };
  const { rawScore } = graderOutput;

  // Binary: pass/fail only — any correct answer is full score
  const baseScore =
    config.strategy === 'binary'
      ? rawScore >= 0.5
        ? 1
        : 0
      : rawScore;

  const hintPenalty = Math.min(hintsUsed * config.penaltyPerHint, 0.5);
  const attemptPenalty = Math.min(
    Math.max(0, attemptsUsed - 1) * config.penaltyPerAttempt,
    0.5,
  );

  const finalRatio = Math.max(0, baseScore - hintPenalty - attemptPenalty);
  const finalScore = Math.round(finalRatio * config.maxScore * 10) / 10;
  const passed = finalRatio >= config.passingThreshold;

  return {
    rawScore: Math.round(rawScore * config.maxScore * 10) / 10,
    hintPenalty: Math.round(hintPenalty * config.maxScore * 10) / 10,
    attemptPenalty: Math.round(attemptPenalty * config.maxScore * 10) / 10,
    finalScore,
    maxScore: config.maxScore,
    passed,
    percentageScore: Math.round(finalRatio * 100),
  };
}

/** Evaluates a rubric submission where each criterion has a score */
export function gradeRubric(
  criterionScores: Record<string, number>,
  rubric: Array<{ id: string; maxPoints: number }>,
  hintsUsed: number,
  attemptsUsed: number,
  scoringConfig: Partial<ScoringConfig> = {},
): ScoreBreakdown {
  const totalMax = rubric.reduce((sum, c) => sum + c.maxPoints, 0);
  const totalEarned = rubric.reduce(
    (sum, c) => sum + Math.min(criterionScores[c.id] ?? 0, c.maxPoints),
    0,
  );
  const rawScore = totalMax > 0 ? totalEarned / totalMax : 0;

  return gradeAttempt(
    { rawScore, feedback: '' },
    hintsUsed,
    attemptsUsed,
    { ...scoringConfig, strategy: 'rubric' },
  );
}
