import { FillInBlankExerciseSchema } from '../../schemas/plugins/fill-in-blank.schema.js';
import type { FillInBlankConfig, FillInBlankAnswer } from '../../schemas/plugins/fill-in-blank.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { FillInBlankRenderer } from './FillInBlank.js';
import { gradeFillInBlank } from './grader.js';

export const FillInBlankPlugin: ExercisePlugin<FillInBlankConfig, FillInBlankAnswer> = {
  type: 'fill-in-blank',
  displayName: 'Fill in the Blank',
  description: 'Complete sentences or code snippets with inline input fields and auto-suggestions.',
  schema: FillInBlankExerciseSchema as never,
  Renderer: FillInBlankRenderer,
  grader: gradeFillInBlank,
  generateHint: (config, hintsUsed) => {
    const blank = config.blanks[hintsUsed];
    if (!blank) return null;
    const answer = blank.acceptedAnswers[0] ?? '';
    return {
      level: Math.min(hintsUsed, 2) as 0 | 1 | 2,
      text: `The ${hintsUsed === 0 ? 'first' : 'next'} blank starts with "${answer[0] ?? '?'}"`,
    };
  },
  samples: [
    {
      id: 'c3d4e5f6-0000-0000-0000-000000000001',
      type: 'fill-in-blank',
      title: 'Python Function Syntax',
      instructions: 'Complete the Python function definition with the correct keywords.',
      config: {
        template: '{{kw1}} greet(name):\n    {{kw2}} f"Hello, {name}!"',
        blanks: [
          {
            id: 'kw1',
            acceptedAnswers: ['def'],
            caseSensitive: true,
            hint: 'This keyword defines a function in Python.',
            suggestions: ['def', 'function', 'fn', 'func'],
          },
          {
            id: 'kw2',
            acceptedAnswers: ['return'],
            caseSensitive: true,
            hint: 'This keyword sends a value back to the caller.',
            suggestions: ['return', 'print', 'yield', 'output'],
          },
        ],
      },
      hints: [
        { level: 0, text: 'Python functions are defined with a specific keyword followed by the function name.' },
        { level: 1, text: 'def is short for "define". return sends the result back.' },
        { level: 2, text: 'def greet(name): ... return f"Hello, {name}!"' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 1, estimatedMinutes: 2, topics: ['python', 'functions'], prerequisites: [] },
    },
    {
      id: 'c3d4e5f6-0000-0000-0000-000000000002',
      type: 'fill-in-blank',
      title: "Ohm's Law",
      instructions: "Fill in Ohm's Law formula. V = voltage (volts), I = current (amps), R = resistance (ohms).",
      config: {
        template: 'V = {{i}} × {{r}}',
        blanks: [
          { id: 'i', acceptedAnswers: ['I', 'i'], caseSensitive: false, hint: 'Current' },
          { id: 'r', acceptedAnswers: ['R', 'r'], caseSensitive: false, hint: 'Resistance' },
        ],
      },
      hints: [
        { level: 0, text: 'Voltage is the product of two other electrical quantities.' },
        { level: 1, text: "Ohm's Law relates Voltage, Current, and Resistance." },
        { level: 2, text: 'V = I × R (Voltage = Current × Resistance)' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 1, estimatedMinutes: 1, topics: ['physics', 'electricity'], prerequisites: [] },
    },
    {
      id: 'c3d4e5f6-0000-0000-0000-000000000003',
      type: 'fill-in-blank',
      title: 'French Verb Conjugation — Être',
      instructions: 'Complete the conjugation of "être" (to be) in present tense.',
      config: {
        template: 'Je {{b1}}  ·  Tu {{b2}}  ·  Il/Elle {{b3}}  ·  Nous {{b4}}  ·  Vous {{b5}}  ·  Ils {{b6}}',
        blanks: [
          { id: 'b1', acceptedAnswers: ['suis'], caseSensitive: false },
          { id: 'b2', acceptedAnswers: ['es'], caseSensitive: false },
          { id: 'b3', acceptedAnswers: ['est'], caseSensitive: false },
          { id: 'b4', acceptedAnswers: ['sommes'], caseSensitive: false },
          { id: 'b5', acceptedAnswers: ['êtes', 'etes'], caseSensitive: false },
          { id: 'b6', acceptedAnswers: ['sont'], caseSensitive: false },
        ],
      },
      hints: [
        { level: 0, text: '"Être" is an irregular verb — its conjugations must be memorized.' },
        { level: 1, text: 'Je suis, Tu es, Il est… these are the singular forms.' },
        { level: 2, text: 'Full conjugation: suis / es / est / sommes / êtes / sont' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.05 },
      metadata: { difficulty: 2, estimatedMinutes: 3, topics: ['french', 'verbs', 'conjugation'], prerequisites: [] },
    },
  ],
};
