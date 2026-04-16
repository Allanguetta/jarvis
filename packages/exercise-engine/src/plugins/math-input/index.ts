import { MathInputExerciseSchema } from '../../schemas/plugins/math-input.schema.js';
import type { MathInputConfig, MathInputAnswer } from '../../schemas/plugins/math-input.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { MathInputRenderer } from './MathInput.js';
import { gradeMathInput } from './grader.js';

export const MathInputPlugin: ExercisePlugin<MathInputConfig, MathInputAnswer> = {
  type: 'math-input',
  displayName: 'Math Input',
  description: 'Type LaTeX expressions with live preview. Auto-evaluated against correct answer.',
  schema: MathInputExerciseSchema as never,
  Renderer: MathInputRenderer,
  grader: gradeMathInput,
  samples: [
    {
      id: 'e5f6g7h8-0000-0000-0000-000000000001',
      type: 'math-input',
      title: 'Quadratic Formula',
      instructions: 'Enter the quadratic formula for solving ax² + bx + c = 0.',
      config: {
        problemLatex: '\\text{Solve: } ax^2 + bx + c = 0',
        expectedLatex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
        tolerance: 1e-6,
        allowEquivalentForms: true,
        alternativeAnswers: ['\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}', 'x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}'],
        inputMode: 'latex',
      },
      hints: [
        { level: 0, text: 'This formula involves a square root and a ± symbol.' },
        { level: 1, text: 'The denominator is 2a. The numerator involves -b and a discriminant.' },
        { level: 2, text: 'x = \\frac{-b ± \\sqrt{b^2 - 4ac}}{2a}', latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 3, topics: ['algebra', 'quadratics'], prerequisites: ['basic-algebra'] },
    },
    {
      id: 'e5f6g7h8-0000-0000-0000-000000000002',
      type: 'math-input',
      title: 'Derivative of a Polynomial',
      instructions: 'Find the derivative of f(x) = 3x⁴ + 2x³ − 5x + 7.',
      config: {
        problemLatex: 'f(x) = 3x^4 + 2x^3 - 5x + 7',
        expectedLatex: '12x^3 + 6x^2 - 5',
        tolerance: 1e-6,
        allowEquivalentForms: true,
        alternativeAnswers: ['f\'(x) = 12x^3 + 6x^2 - 5'],
        inputMode: 'latex',
      },
      hints: [
        { level: 0, text: 'Apply the power rule: d/dx(xⁿ) = n·xⁿ⁻¹ to each term.' },
        { level: 1, text: 'd/dx(3x⁴) = 12x³. What are the derivatives of the remaining terms?' },
        { level: 2, text: '12x³ + 6x² - 5. Constants (like 7) differentiate to 0.', latex: '12x^3 + 6x^2 - 5' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 3, topics: ['calculus', 'derivatives'], prerequisites: ['power-rule'] },
    },
    {
      id: 'e5f6g7h8-0000-0000-0000-000000000003',
      type: 'math-input',
      title: '2×2 Matrix Determinant',
      instructions: 'Calculate the determinant of matrix A.',
      config: {
        problemLatex: 'A = \\begin{pmatrix} 3 & 7 \\\\ 1 & -2 \\end{pmatrix}',
        expectedLatex: '-13',
        tolerance: 0.01,
        allowEquivalentForms: true,
        inputMode: 'latex',
      },
      hints: [
        { level: 0, text: 'The determinant of a 2×2 matrix uses the diagonal elements.' },
        { level: 1, text: 'det(A) = ad - bc for [[a,b],[c,d]].' },
        { level: 2, text: 'det = (3)(−2) − (7)(1) = −6 − 7 = −13' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.15 },
      metadata: { difficulty: 2, estimatedMinutes: 3, topics: ['linear-algebra', 'matrices', 'determinants'], prerequisites: [] },
    },
  ],
};
