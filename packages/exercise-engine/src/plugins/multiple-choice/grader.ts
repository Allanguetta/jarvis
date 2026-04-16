import type { GraderOutput } from '../../types/plugin.js';
import type { MultipleChoiceConfig, MultipleChoiceAnswer } from '../../schemas/plugins/multiple-choice.schema.js';

export function gradeMultipleChoice(
  config: MultipleChoiceConfig,
  answer: MultipleChoiceAnswer,
): GraderOutput {
  const { correctOptionIds, options, allowMultiple } = config;
  const selected = answer.selectedOptionIds;

  if (selected.length === 0) {
    return { rawScore: 0, feedback: 'No answer selected.' };
  }

  if (!allowMultiple) {
    // Single select
    const correct = selected[0] === correctOptionIds[0];
    const correctOption = options.find((o) => o.id === correctOptionIds[0]);
    const selectedOption = options.find((o) => o.id === selected[0]);

    return {
      rawScore: correct ? 1 : 0,
      feedback: correct
        ? `Correct! ${correctOption?.explanation ?? ''}`
        : `Incorrect. The correct answer is: "${correctOption?.text ?? ''}"${
            selectedOption?.explanation ? `. ${selectedOption.explanation}` : ''
          }`,
    };
  }

  // Multi-select: partial credit per correct option
  const totalCorrect = correctOptionIds.length;
  const correctlySelected = selected.filter((id) => correctOptionIds.includes(id));
  const incorrectlySelected = selected.filter((id) => !correctOptionIds.includes(id));

  const rawScore = Math.max(
    0,
    (correctlySelected.length - incorrectlySelected.length) / totalCorrect,
  );

  const breakdown = options.map((opt) => {
    const shouldBeSelected = correctOptionIds.includes(opt.id);
    const wasSelected = selected.includes(opt.id);
    const correct = shouldBeSelected === wasSelected;
    return {
      id: opt.id,
      label: opt.text,
      correct,
      points: correct ? Math.round((1 / totalCorrect) * 100) / 100 : 0,
    };
  });

  const allCorrect = rawScore >= 1;
  return {
    rawScore,
    feedback: allCorrect
      ? 'All correct!'
      : rawScore > 0
        ? `Partially correct. You got ${correctlySelected.length}/${totalCorrect} correct selections.`
        : 'Incorrect. Review the answer options and try again.',
    breakdown,
  };
}
