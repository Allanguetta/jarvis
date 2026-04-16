import { MultipleChoiceExerciseSchema } from '../../schemas/plugins/multiple-choice.schema.js';
import type { MultipleChoiceConfig, MultipleChoiceAnswer } from '../../schemas/plugins/multiple-choice.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { MultipleChoiceRenderer } from './MultipleChoice.js';
import { gradeMultipleChoice } from './grader.js';

export const MultipleChoicePlugin: ExercisePlugin<MultipleChoiceConfig, MultipleChoiceAnswer> = {
  type: 'multiple-choice',
  displayName: 'Multiple Choice',
  description: 'Single or multi-select questions with optional image options and explanations.',
  schema: MultipleChoiceExerciseSchema as never,
  Renderer: MultipleChoiceRenderer,
  grader: gradeMultipleChoice,
  generateHint: (config, hintsUsed) => {
    const wrongOptions = config.options.filter((o) => !config.correctOptionIds.includes(o.id));
    const toEliminate = wrongOptions[hintsUsed];
    if (!toEliminate) return null;
    return {
      level: Math.min(hintsUsed, 2) as 0 | 1 | 2,
      text: `Hint: "${toEliminate.text}" is not the correct answer.`,
    };
  },
  samples: [
    {
      id: 'a1b2c3d4-0000-0000-0000-000000000001',
      type: 'multiple-choice',
      title: 'JavaScript Variable Hoisting',
      instructions: 'Select the correct output of the following code snippet.',
      config: {
        options: [
          { id: 'a', text: 'undefined', explanation: 'Correct! var declarations are hoisted but not initialized.' },
          { id: 'b', text: 'ReferenceError', explanation: 'This would happen with let/const, not var.' },
          { id: 'c', text: '"hello"', explanation: 'The assignment runs after the console.log.' },
          { id: 'd', text: 'null', explanation: 'null is not the default value for hoisted vars.' },
        ],
        correctOptionIds: ['a'],
        allowMultiple: false,
        shuffleOptions: true,
      },
      hints: [
        { level: 0, text: 'Think about what "hoisting" means for var declarations.' },
        { level: 1, text: 'var declarations are moved to the top of their scope, but only the declaration — not the assignment.' },
        { level: 2, text: 'Before line 1 runs: var x; exists. The value is undefined until x = "hello" executes.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 2, topics: ['javascript', 'hoisting'], prerequisites: [] },
      feedbackTemplates: { a: 'Correct! var is function-scoped and hoisted without initialization.', b: 'ReferenceError only occurs with temporal dead zone (let/const).' },
    },
    {
      id: 'a1b2c3d4-0000-0000-0000-000000000002',
      type: 'multiple-choice',
      title: 'Photosynthesis Process',
      instructions: 'Which molecules are the PRIMARY reactants in the light-dependent reactions of photosynthesis?',
      config: {
        options: [
          { id: 'a', text: 'H₂O and light energy' },
          { id: 'b', text: 'CO₂ and ATP' },
          { id: 'c', text: 'Glucose and O₂' },
          { id: 'd', text: 'NADPH and Calvin cycle intermediates' },
        ],
        correctOptionIds: ['a'],
        allowMultiple: false,
        shuffleOptions: true,
      },
      hints: [
        { level: 0, text: 'Light-dependent reactions occur in the thylakoid membrane.' },
        { level: 1, text: 'Water splitting (photolysis) is a key step — what does it split?' },
        { level: 2, text: 'Water + sunlight → ATP + NADPH + O₂ in the light reactions.' },
      ],
      multiAttempt: { maxAttempts: 2, hintSchedule: [0, 1], penaltyPerAttempt: 0.15 },
      metadata: { difficulty: 2, estimatedMinutes: 2, topics: ['biology', 'photosynthesis'], prerequisites: [] },
    },
    {
      id: 'a1b2c3d4-0000-0000-0000-000000000003',
      type: 'multiple-choice',
      title: 'Big-O Sorting Algorithms',
      instructions: 'Select ALL sorting algorithms with O(n log n) average-case time complexity.',
      config: {
        options: [
          { id: 'a', text: 'Merge Sort', explanation: 'Merge sort is always O(n log n).' },
          { id: 'b', text: 'Quick Sort', explanation: 'Quick sort is O(n log n) on average, O(n²) worst case.' },
          { id: 'c', text: 'Bubble Sort', explanation: 'Bubble sort is O(n²) — not a good choice.' },
          { id: 'd', text: 'Heap Sort', explanation: 'Heap sort is always O(n log n).' },
          { id: 'e', text: 'Insertion Sort', explanation: 'Insertion sort is O(n²) average.' },
        ],
        correctOptionIds: ['a', 'b', 'd'],
        allowMultiple: true,
        shuffleOptions: false,
      },
      hints: [
        { level: 0, text: 'Think about which algorithms use a divide-and-conquer approach.' },
        { level: 1, text: 'O(n log n) algorithms typically split the problem in half repeatedly.' },
        { level: 2, text: 'Merge sort, Quick sort (average), and Heap sort all achieve O(n log n).' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 3, estimatedMinutes: 3, topics: ['algorithms', 'sorting', 'complexity'], prerequisites: ['big-o-notation'] },
    },
  ],
};
