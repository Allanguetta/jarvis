import { CodeChallengeExerciseSchema } from '../../schemas/plugins/code-challenge.schema.js';
import type { CodeChallengeConfig, CodeChallengeAnswer } from '../../schemas/plugins/code-challenge.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { CodeChallengeRenderer } from './CodeChallenge.js';
import { gradeCodeChallenge } from './grader.js';

export const CodeChallengePlugin: ExercisePlugin<CodeChallengeConfig, CodeChallengeAnswer> = {
  type: 'code-challenge',
  displayName: 'Code Challenge',
  description: 'Write code that passes automated test cases. Supports JavaScript with live execution.',
  schema: CodeChallengeExerciseSchema as never,
  Renderer: CodeChallengeRenderer,
  grader: gradeCodeChallenge,
  samples: [
    {
      id: 'd4e5f6g7-0000-0000-0000-000000000001',
      type: 'code-challenge',
      title: 'Reverse a String',
      instructions: 'Write a function called `solution` that takes a string and returns it reversed.',
      config: {
        language: 'javascript',
        starterCode: '// Write your solution here\nfunction solution(s) {\n  // your code\n}',
        testCases: [
          { id: 'tc1', description: 'Reverses "hello"', input: '"hello"', expectedOutput: 'olleh', isHidden: false },
          { id: 'tc2', description: 'Reverses "racecar" (palindrome)', input: '"racecar"', expectedOutput: 'racecar', isHidden: false },
          { id: 'tc3', description: 'Handles empty string', input: '""', expectedOutput: '', isHidden: false },
          { id: 'tc4', description: 'Hidden edge case', input: '"  spaces  "', expectedOutput: '  secaps  ', isHidden: true },
        ],
        timeoutMs: 3000,
        solutionCode: 'function solution(s) { return s.split("").reverse().join(""); }',
      },
      hints: [
        { level: 0, text: 'Think about how you would reverse an array, then apply the same idea to a string.' },
        { level: 1, text: 'You can convert a string to an array of characters, reverse it, then join it back.' },
        { level: 2, text: 'Use s.split("") to get an array, .reverse() to flip it, .join("") to reassemble.' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 0, 1, 2], penaltyPerAttempt: 0.05 },
      metadata: { difficulty: 1, estimatedMinutes: 5, topics: ['javascript', 'strings'], prerequisites: [] },
    },
    {
      id: 'd4e5f6g7-0000-0000-0000-000000000002',
      type: 'code-challenge',
      title: 'Fibonacci Sequence',
      instructions: 'Write a function `solution(n)` that returns the nth Fibonacci number (0-indexed: solution(0) = 0, solution(1) = 1).',
      config: {
        language: 'javascript',
        starterCode: 'function solution(n) {\n  // Return the nth Fibonacci number\n}',
        testCases: [
          { id: 'tc1', description: 'F(0) = 0', input: '0', expectedOutput: '0', isHidden: false },
          { id: 'tc2', description: 'F(1) = 1', input: '1', expectedOutput: '1', isHidden: false },
          { id: 'tc3', description: 'F(7) = 13', input: '7', expectedOutput: '13', isHidden: false },
          { id: 'tc4', description: 'F(10) = 55', input: '10', expectedOutput: '55', isHidden: true },
        ],
        timeoutMs: 3000,
      },
      hints: [
        { level: 0, text: 'Each Fibonacci number is the sum of the two preceding ones.' },
        { level: 1, text: 'You can solve this recursively: fib(n) = fib(n-1) + fib(n-2)' },
        { level: 2, text: 'For efficiency, try an iterative approach: track two variables and loop n times.' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.05 },
      metadata: { difficulty: 2, estimatedMinutes: 8, topics: ['javascript', 'recursion', 'algorithms'], prerequisites: [] },
    },
    {
      id: 'd4e5f6g7-0000-0000-0000-000000000003',
      type: 'code-challenge',
      title: 'Binary Search',
      instructions: 'Write `solution(arr, target)` that performs binary search on a sorted array. Return the index of target, or -1 if not found.',
      config: {
        language: 'javascript',
        starterCode: 'function solution(arr, target) {\n  // Implement binary search\n  // arr is a sorted array, target is the value to find\n}',
        testCases: [
          { id: 'tc1', description: 'Finds element in middle', input: '[[1,3,5,7,9], 5]', expectedOutput: '2', isHidden: false },
          { id: 'tc2', description: 'Element not found', input: '[[1,3,5,7,9], 4]', expectedOutput: '-1', isHidden: false },
          { id: 'tc3', description: 'First element', input: '[[2,4,6,8,10], 2]', expectedOutput: '0', isHidden: false },
          { id: 'tc4', description: 'Large array', input: '[[1,2,3,4,5,6,7,8,9,10], 7]', expectedOutput: '6', isHidden: true },
        ],
        timeoutMs: 3000,
      },
      hints: [
        { level: 0, text: 'Binary search works by repeatedly halving the search space.' },
        { level: 1, text: 'Maintain left and right pointers. Compare the middle element to the target.' },
        { level: 2, text: 'If arr[mid] === target return mid. If target > arr[mid], left = mid+1. Else right = mid-1.' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.05 },
      metadata: { difficulty: 3, estimatedMinutes: 10, topics: ['algorithms', 'binary-search', 'javascript'], prerequisites: ['arrays', 'loops'] },
    },
  ],
};
