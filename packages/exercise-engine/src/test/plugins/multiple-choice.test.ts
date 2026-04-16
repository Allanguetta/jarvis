import { describe, it, expect } from 'vitest';
import { gradeMultipleChoice } from '../../plugins/multiple-choice/grader.js';
import { MultipleChoicePlugin } from '../../plugins/multiple-choice/index.js';

const singleSelectConfig = {
  options: [
    { id: 'a', text: 'Option A', explanation: 'Correct option' },
    { id: 'b', text: 'Option B' },
    { id: 'c', text: 'Option C' },
  ],
  correctOptionIds: ['a'],
  allowMultiple: false,
  shuffleOptions: false,
};

const multiSelectConfig = {
  options: [
    { id: 'a', text: 'Merge Sort' },
    { id: 'b', text: 'Quick Sort' },
    { id: 'c', text: 'Bubble Sort' },
  ],
  correctOptionIds: ['a', 'b'],
  allowMultiple: true,
  shuffleOptions: false,
};

describe('MultipleChoice grader', () => {
  it('awards full score for correct single selection', () => {
    const result = gradeMultipleChoice(singleSelectConfig, { selectedOptionIds: ['a'] });
    expect(result.rawScore).toBe(1);
  });

  it('awards zero score for wrong single selection', () => {
    const result = gradeMultipleChoice(singleSelectConfig, { selectedOptionIds: ['b'] });
    expect(result.rawScore).toBe(0);
  });

  it('returns zero for empty selection', () => {
    const result = gradeMultipleChoice(singleSelectConfig, { selectedOptionIds: [] });
    expect(result.rawScore).toBe(0);
  });

  it('awards partial credit for multi-select with one correct and none wrong', () => {
    const result = gradeMultipleChoice(multiSelectConfig, { selectedOptionIds: ['a'] });
    expect(result.rawScore).toBeGreaterThan(0);
    expect(result.rawScore).toBeLessThan(1);
  });

  it('awards full score for correct multi-select', () => {
    const result = gradeMultipleChoice(multiSelectConfig, { selectedOptionIds: ['a', 'b'] });
    expect(result.rawScore).toBe(1);
  });

  it('reduces score for incorrect selections in multi-select', () => {
    const allCorrect = gradeMultipleChoice(multiSelectConfig, { selectedOptionIds: ['a', 'b'] });
    const withWrong = gradeMultipleChoice(multiSelectConfig, { selectedOptionIds: ['a', 'b', 'c'] });
    expect(withWrong.rawScore).toBeLessThan(allCorrect.rawScore);
  });

  it('provides breakdown for multi-select', () => {
    const result = gradeMultipleChoice(multiSelectConfig, { selectedOptionIds: ['a'] });
    expect(result.breakdown).toBeDefined();
    expect(result.breakdown!.length).toBe(3);
  });
});

describe('MultipleChoicePlugin', () => {
  it('has correct type', () => {
    expect(MultipleChoicePlugin.type).toBe('multiple-choice');
  });

  it('has 3 sample exercises', () => {
    expect(MultipleChoicePlugin.samples).toHaveLength(3);
  });

  it('generateHint eliminates a wrong option', () => {
    const hint = MultipleChoicePlugin.generateHint?.(singleSelectConfig, 0);
    expect(hint).not.toBeNull();
    expect(hint?.text).toContain('not the correct answer');
  });
});
