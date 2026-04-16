import { describe, it, expect } from 'vitest';
import { gradeFillInBlank } from '../../plugins/fill-in-blank/grader.js';
import { FillInBlankPlugin } from '../../plugins/fill-in-blank/index.js';

const config = {
  template: '{{b1}} greet(): {{b2}} "Hello"',
  blanks: [
    { id: 'b1', acceptedAnswers: ['def'], caseSensitive: true },
    { id: 'b2', acceptedAnswers: ['return'], caseSensitive: true },
  ],
};

describe('FillInBlank grader', () => {
  it('awards full score when all blanks correct', () => {
    const result = gradeFillInBlank(config, { values: { b1: 'def', b2: 'return' } });
    expect(result.rawScore).toBe(1);
  });

  it('awards partial credit for one correct blank', () => {
    const result = gradeFillInBlank(config, { values: { b1: 'def', b2: 'print' } });
    expect(result.rawScore).toBe(0.5);
  });

  it('awards zero for all wrong', () => {
    const result = gradeFillInBlank(config, { values: { b1: 'function', b2: 'print' } });
    expect(result.rawScore).toBe(0);
  });

  it('respects caseSensitive=true', () => {
    const result = gradeFillInBlank(config, { values: { b1: 'DEF', b2: 'return' } });
    expect(result.rawScore).toBe(0.5); // b1 wrong (case), b2 correct
  });

  it('accepts all acceptedAnswers', () => {
    const caseInsensitive = {
      template: 'Answer: {{b1}}',
      blanks: [{ id: 'b1', acceptedAnswers: ['yes', 'true', 'correct'], caseSensitive: false }],
    };
    expect(gradeFillInBlank(caseInsensitive, { values: { b1: 'YES' } }).rawScore).toBe(1);
    expect(gradeFillInBlank(caseInsensitive, { values: { b1: 'TRUE' } }).rawScore).toBe(1);
  });
});

describe('FillInBlankPlugin', () => {
  it('has 3 samples', () => {
    expect(FillInBlankPlugin.samples).toHaveLength(3);
  });

  it('generates a hint revealing first character', () => {
    const hint = FillInBlankPlugin.generateHint?.(config, 0);
    expect(hint?.text).toContain('d'); // first char of 'def'
  });
});
