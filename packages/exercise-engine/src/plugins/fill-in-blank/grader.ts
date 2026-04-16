import type { GraderOutput } from '../../types/plugin.js';
import type { FillInBlankConfig, FillInBlankAnswer } from '../../schemas/plugins/fill-in-blank.schema.js';

export function gradeFillInBlank(
  config: FillInBlankConfig,
  answer: FillInBlankAnswer,
): GraderOutput {
  const results = config.blanks.map((blank) => {
    const userVal = answer.values[blank.id]?.trim() ?? '';

    // Regex match
    if (blank.regexPattern) {
      const flags = blank.caseSensitive ? '' : 'i';
      const regex = new RegExp(`^${blank.regexPattern}$`, flags);
      const correct = regex.test(userVal);
      return {
        id: blank.id,
        label: `Blank (${blank.acceptedAnswers[0]})`,
        correct,
        points: correct ? 1 / config.blanks.length : 0,
      };
    }

    // Exact match against accepted answers
    const correct = blank.acceptedAnswers.some((accepted) =>
      blank.caseSensitive
        ? userVal === accepted
        : userVal.toLowerCase() === accepted.toLowerCase(),
    );
    return {
      id: blank.id,
      label: `Blank (${blank.acceptedAnswers[0]})`,
      correct,
      points: correct ? 1 / config.blanks.length : 0,
    };
  });

  const correctCount = results.filter((r) => r.correct).length;
  const rawScore = correctCount / config.blanks.length;

  const allCorrect = correctCount === config.blanks.length;
  const incorrectBlanks = results
    .filter((r) => !r.correct)
    .map((r, i) => {
      const blank = config.blanks.find((b) => b.id === r.id);
      return blank?.acceptedAnswers[0] ?? `blank ${i + 1}`;
    });

  return {
    rawScore,
    feedback: allCorrect
      ? 'All blanks filled correctly!'
      : `${correctCount}/${config.blanks.length} correct. Missed: ${incorrectBlanks.join(', ')}.`,
    breakdown: results,
  };
}
