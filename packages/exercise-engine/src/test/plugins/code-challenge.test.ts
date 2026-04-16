import { describe, it, expect } from 'vitest';
import { gradeCodeChallenge, runTestCases } from '../../plugins/code-challenge/grader.js';
import { CodeChallengePlugin } from '../../plugins/code-challenge/index.js';

const reverseConfig = {
  language: 'javascript' as const,
  starterCode: 'function solution(s) {}',
  testCases: [
    { id: 'tc1', description: 'Reverses "hello"', input: '"hello"', expectedOutput: 'olleh', isHidden: false },
    { id: 'tc2', description: 'Empty string', input: '""', expectedOutput: '', isHidden: false },
  ],
  timeoutMs: 3000,
};

describe('CodeChallenge grader', () => {
  it('passes all test cases for correct solution', () => {
    const result = gradeCodeChallenge(
      reverseConfig,
      { code: 'function solution(s) { return s.split("").reverse().join(""); }' },
    );
    expect(result.rawScore).toBe(1);
    expect(result.feedback).toContain('All');
  });

  it('fails all test cases for empty function', () => {
    const result = gradeCodeChallenge(
      reverseConfig,
      { code: 'function solution(s) { }' },
    );
    expect(result.rawScore).toBe(0);
  });

  it('awards partial credit when some tests pass', () => {
    // Function that reverses non-empty strings but crashes on empty
    const code = 'function solution(s) { if (!s) throw new Error(); return s.split("").reverse().join(""); }';
    const result = gradeCodeChallenge(reverseConfig, { code });
    expect(result.rawScore).toBeGreaterThan(0);
    expect(result.rawScore).toBeLessThan(1);
  });

  it('returns error message for syntax errors', () => {
    const result = gradeCodeChallenge(
      reverseConfig,
      { code: 'function solution(s) { return !!!invalid syntax' },
    );
    expect(result.rawScore).toBe(0);
  });
});

describe('CodeChallengePlugin', () => {
  it('has 3 sample exercises', () => {
    expect(CodeChallengePlugin.samples).toHaveLength(3);
  });

  it('all samples have at least one non-hidden test case', () => {
    for (const sample of CodeChallengePlugin.samples) {
      const visible = sample.config.testCases.filter((tc) => !tc.isHidden);
      expect(visible.length).toBeGreaterThan(0);
    }
  });
});
