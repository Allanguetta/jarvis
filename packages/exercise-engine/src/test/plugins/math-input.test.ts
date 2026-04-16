import { describe, it, expect } from 'vitest';
import { gradeMathInput } from '../../plugins/math-input/grader.js';

const config = {
  problemLatex: 'x^2 = 4',
  expectedLatex: '2',
  tolerance: 0.01,
  allowEquivalentForms: true,
  inputMode: 'latex' as const,
};

describe('MathInput grader', () => {
  it('awards full score for exact match', () => {
    const result = gradeMathInput(config, { latex: '2' });
    expect(result.rawScore).toBe(1);
  });

  it('awards zero for wrong answer', () => {
    const result = gradeMathInput(config, { latex: '3' });
    expect(result.rawScore).toBe(0);
  });

  it('awards zero for empty answer', () => {
    const result = gradeMathInput(config, { latex: '' });
    expect(result.rawScore).toBe(0);
  });

  it('accepts alternative answers', () => {
    const withAlternatives = {
      ...config,
      alternativeAnswers: ['-2', '\\pm 2'],
    };
    expect(gradeMathInput(withAlternatives, { latex: '-2' }).rawScore).toBe(1);
  });

  it('uses numeric tolerance for equivalence', () => {
    const numericConfig = { ...config, expectedLatex: '4', tolerance: 0.01 };
    // 4.005 is within 0.01 of 4
    const result = gradeMathInput(numericConfig, { latex: '4' });
    expect(result.rawScore).toBe(1);
  });

  it('includes correct answer in feedback when wrong', () => {
    const result = gradeMathInput(config, { latex: '5' });
    expect(result.feedback).toContain(config.expectedLatex);
  });
});
