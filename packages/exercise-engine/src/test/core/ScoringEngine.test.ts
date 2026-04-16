import { describe, it, expect } from 'vitest';
import { gradeAttempt, gradeRubric } from '../../core/ScoringEngine.js';

describe('ScoringEngine.gradeAttempt', () => {
  it('returns full score for perfect answer with no hints or retries', () => {
    const result = gradeAttempt({ rawScore: 1, feedback: 'Correct' }, 0, 1);
    expect(result.finalScore).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.percentageScore).toBe(100);
  });

  it('returns zero score for completely wrong answer', () => {
    const result = gradeAttempt({ rawScore: 0, feedback: 'Wrong' }, 0, 1);
    expect(result.finalScore).toBe(0);
    expect(result.passed).toBe(false);
  });

  it('applies hint penalty per hint used', () => {
    const noHints = gradeAttempt({ rawScore: 1, feedback: '' }, 0, 1);
    const oneHint = gradeAttempt({ rawScore: 1, feedback: '' }, 1, 1);
    const threeHints = gradeAttempt({ rawScore: 1, feedback: '' }, 3, 1);

    expect(oneHint.finalScore).toBeLessThan(noHints.finalScore);
    expect(threeHints.finalScore).toBeLessThan(oneHint.finalScore);
    expect(oneHint.hintPenalty).toBe(5); // 0.05 * 100
  });

  it('applies attempt penalty starting from second attempt', () => {
    const firstAttempt = gradeAttempt({ rawScore: 1, feedback: '' }, 0, 1);
    const secondAttempt = gradeAttempt({ rawScore: 1, feedback: '' }, 0, 2);
    const thirdAttempt = gradeAttempt({ rawScore: 1, feedback: '' }, 0, 3);

    expect(firstAttempt.attemptPenalty).toBe(0);
    expect(secondAttempt.attemptPenalty).toBe(10); // 0.1 * 100
    expect(thirdAttempt.attemptPenalty).toBe(20);
  });

  it('never goes below zero', () => {
    const result = gradeAttempt({ rawScore: 0.1, feedback: '' }, 10, 10);
    expect(result.finalScore).toBeGreaterThanOrEqual(0);
  });

  it('uses binary strategy — maps score to 0 or 1', () => {
    const pass = gradeAttempt({ rawScore: 0.8, feedback: '' }, 0, 1, { strategy: 'binary' });
    const fail = gradeAttempt({ rawScore: 0.4, feedback: '' }, 0, 1, { strategy: 'binary' });
    expect(pass.finalScore).toBe(100);
    expect(fail.finalScore).toBe(0);
  });

  it('uses custom maxScore', () => {
    const result = gradeAttempt({ rawScore: 1, feedback: '' }, 0, 1, { maxScore: 50 });
    expect(result.finalScore).toBe(50);
    expect(result.maxScore).toBe(50);
  });

  it('marks as passed when score meets passing threshold', () => {
    const justPasses = gradeAttempt({ rawScore: 0.7, feedback: '' }, 0, 1, { passingThreshold: 0.7 });
    const justFails = gradeAttempt({ rawScore: 0.69, feedback: '' }, 0, 1, { passingThreshold: 0.7 });
    expect(justPasses.passed).toBe(true);
    expect(justFails.passed).toBe(false);
  });
});

describe('ScoringEngine.gradeRubric', () => {
  const rubric = [
    { id: 'r1', maxPoints: 3 },
    { id: 'r2', maxPoints: 2 },
  ];

  it('grades rubric with full credit', () => {
    const result = gradeRubric({ r1: 3, r2: 2 }, rubric, 0, 1);
    expect(result.finalScore).toBe(100);
    expect(result.passed).toBe(true);
  });

  it('grades rubric with partial credit', () => {
    const result = gradeRubric({ r1: 1, r2: 1 }, rubric, 0, 1);
    // rawScore = (1+1)/(3+2) = 0.4
    expect(result.passed).toBe(false);
    expect(result.rawScore).toBe(40);
  });

  it('caps criterion score at maxPoints', () => {
    const result = gradeRubric({ r1: 5, r2: 5 }, rubric, 0, 1);
    expect(result.finalScore).toBe(100);
  });
});
