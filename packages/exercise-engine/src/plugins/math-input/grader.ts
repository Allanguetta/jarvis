import type { GraderOutput } from '../../types/plugin.js';
import type { MathInputConfig, MathInputAnswer } from '../../schemas/plugins/math-input.schema.js';

/** Normalize LaTeX string for comparison */
function normalizeLaTeX(latex: string): string {
  return latex
    .replace(/\s+/g, '')
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\{([^{}]+)\}/g, '$1') // collapse single-element braces
    .toLowerCase()
    .trim();
}

/** Try numeric evaluation of a simple LaTeX expression */
function tryEvaluate(latex: string): number | null {
  try {
    // Strip LaTeX commands for simple numeric evaluation
    const expr = latex
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]+)\}/g, 'Math.sqrt($1)')
      .replace(/\\pi/g, String(Math.PI))
      .replace(/\^/g, '**')
      .replace(/[a-zA-Z\\{}]/g, '');

    if (!expr.match(/^[\d\s+\-*/().]+$/)) return null;
    // eslint-disable-next-line no-new-func
    return Function(`"use strict"; return (${expr})`)() as number;
  } catch {
    return null;
  }
}

export function gradeMathInput(
  config: MathInputConfig,
  answer: MathInputAnswer,
): GraderOutput {
  const submitted = answer.latex.trim();

  if (!submitted) {
    return { rawScore: 0, feedback: 'No answer entered.' };
  }

  // 1. Check against alternative answers first
  if (config.alternativeAnswers) {
    for (const alt of config.alternativeAnswers) {
      if (normalizeLaTeX(submitted) === normalizeLaTeX(alt)) {
        return { rawScore: 1, feedback: 'Correct!' };
      }
    }
  }

  // 2. Exact structural match
  if (normalizeLaTeX(submitted) === normalizeLaTeX(config.expectedLatex)) {
    return { rawScore: 1, feedback: 'Correct!' };
  }

  // 3. Numeric equivalence (for numeric answers)
  if (config.allowEquivalentForms) {
    const submittedVal = tryEvaluate(submitted);
    const expectedVal = tryEvaluate(config.expectedLatex);

    if (submittedVal !== null && expectedVal !== null) {
      const withinTolerance = Math.abs(submittedVal - expectedVal) <= config.tolerance;
      if (withinTolerance) {
        return {
          rawScore: 1,
          feedback: 'Correct! (Numerically equivalent)',
        };
      }
    }
  }

  return {
    rawScore: 0,
    feedback: `Incorrect. The correct answer is: \\(${config.expectedLatex}\\)`,
  };
}
