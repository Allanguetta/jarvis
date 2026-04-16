import type { GraderOutput } from '../../types/plugin.js';
import type { CodeChallengeConfig, CodeChallengeAnswer, TestCaseResult } from '../../schemas/plugins/code-challenge.schema.js';

/**
 * Executes JavaScript code in a sandboxed Function scope.
 * Returns stdout as a string (captured via console.log override).
 */
function runJavaScript(code: string, input: string, timeoutMs: number): { output: string; error?: string } {
  try {
    const logs: string[] = [];
    const fakeConsole = {
      log: (...args: unknown[]) => logs.push(args.map(String).join(' ')),
      error: (...args: unknown[]) => logs.push(args.map(String).join(' ')),
    };

    // Build a function that captures console output
    const fn = new Function(
      'console', 'input',
      `${code}\n// auto-call\nif (typeof solution !== 'undefined') { console.log(solution(input)); } else if (typeof main !== 'undefined') { main(); }`,
    );

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Execution timed out')), timeoutMs),
    );

    fn(fakeConsole, input);
    return { output: logs.join('\n').trim() };
  } catch (err) {
    return { output: '', error: err instanceof Error ? err.message : String(err) };
  }
}

export function runTestCases(
  config: CodeChallengeConfig,
  code: string,
): TestCaseResult[] {
  if (config.language === 'python') {
    // Python can't run in the browser — return a placeholder
    return config.testCases.map((tc) => ({
      id: tc.id,
      passed: false,
      actualOutput: '',
      error: 'Python execution requires a server-side sandbox.',
    }));
  }

  return config.testCases.map((tc) => {
    const { output, error } = runJavaScript(code, tc.input, config.timeoutMs);
    const passed = !error && output.trim() === tc.expectedOutput.trim();
    return {
      id: tc.id,
      passed,
      actualOutput: error ? '' : output,
      error,
    };
  });
}

export function gradeCodeChallenge(
  config: CodeChallengeConfig,
  answer: CodeChallengeAnswer,
): GraderOutput {
  const results = runTestCases(config, answer.code);
  const passed = results.filter((r) => r.passed).length;
  const total = results.length;
  const rawScore = total > 0 ? passed / total : 0;

  const breakdown = results.map((r) => {
    const tc = config.testCases.find((t) => t.id === r.id);
    return {
      id: r.id,
      label: tc?.isHidden ? 'Hidden test' : (tc?.description ?? r.id),
      correct: r.passed,
      points: r.passed ? 1 / total : 0,
    };
  });

  return {
    rawScore,
    feedback:
      rawScore === 1
        ? `All ${total} test cases passed!`
        : rawScore > 0
          ? `${passed}/${total} test cases passed.`
          : results[0]?.error
            ? `Error: ${results[0].error}`
            : 'No test cases passed. Check your logic.',
    breakdown,
  };
}
