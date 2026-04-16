'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface CodeSandboxProps {
  language?: 'javascript' | 'python';
  starterCode?: string;
  title?: string;
  description?: string;
  testCases?: Array<{ label: string; input: string; expected: string }>;
  hints?: string[];
}

// ── Safe JS executor ───────────────────────────────────────────────────────────

interface RunResult {
  output: string[];
  error?: string;
  testResults?: Array<{ label: string; passed: boolean; got?: string; expected: string }>;
}

function runJavaScript(code: string, testCases?: CodeSandboxProps['testCases']): RunResult {
  const logs: string[] = [];

  const fakeConsole = {
    log: (...args: unknown[]) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ')),
    error: (...args: unknown[]) => logs.push('[error] ' + args.map(String).join(' ')),
    warn: (...args: unknown[]) => logs.push('[warn] ' + args.map(String).join(' ')),
  };

  try {
    // Wrap in sandbox using Function constructor
    const sandbox = new Function('console', code);
    sandbox(fakeConsole);

    const testResults = testCases?.map(tc => {
      try {
        const testFn = new Function('console', `${code}\n; return (function(){ try { return String(${tc.input}) } catch(e) { return 'error: '+e.message } })()`);
        const got = String(testFn(fakeConsole));
        return { label: tc.label, passed: got.trim() === tc.expected.trim(), got, expected: tc.expected };
      } catch (e) {
        return { label: tc.label, passed: false, got: `Error: ${(e as Error).message}`, expected: tc.expected };
      }
    });

    return { output: logs, testResults };
  } catch (e) {
    return { output: logs, error: (e as Error).message };
  }
}

// ── Line number textarea ───────────────────────────────────────────────────────

function CodeEditor({ value, onChange, language, readOnly }: {
  value: string; onChange: (v: string) => void; language: string; readOnly?: boolean;
}) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const lineCount = value.split('\n').length;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newVal = value.substring(0, start) + '  ' + value.substring(end);
      onChange(newVal);
      requestAnimationFrame(() => {
        if (taRef.current) {
          taRef.current.selectionStart = taRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  return (
    <div className="relative flex overflow-hidden font-mono text-[13px] leading-6">
      {/* Line numbers */}
      <div className="select-none text-right pr-3 pl-3 py-4 text-sf-muted bg-sf-elevated border-r border-sf-border-sub min-w-[44px] text-[11px] leading-6" aria-hidden>
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      {/* Code area */}
      <textarea
        ref={taRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        readOnly={readOnly}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        className="flex-1 resize-none bg-sf-bg text-sf-text px-4 py-4 focus:outline-none leading-6 min-h-[220px]"
        style={{ tabSize: 2 }}
      />
    </div>
  );
}

// ── Preset examples ────────────────────────────────────────────────────────────

const JS_PRESETS = [
  {
    label: 'Fibonacci',
    code: `// Fibonacci sequence
function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

for (let i = 0; i < 10; i++) {
  console.log(\`fib(\${i}) = \${fibonacci(i)}\`);
}`,
    tests: [
      { label: 'fib(0) = 0', input: 'fibonacci(0)', expected: '0' },
      { label: 'fib(5) = 5', input: 'fibonacci(5)', expected: '5' },
      { label: 'fib(10) = 55', input: 'fibonacci(10)', expected: '55' },
    ],
    hints: ['Think recursively: fib(n) = fib(n-1) + fib(n-2)', 'Don\'t forget the base cases: fib(0)=0, fib(1)=1'],
  },
  {
    label: 'Binary Search',
    code: `// Binary search — O(log n)
function binarySearch(arr, target) {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}

const sorted = [1, 3, 5, 7, 9, 11, 13, 15];
console.log(binarySearch(sorted, 7));   // 3
console.log(binarySearch(sorted, 10));  // -1`,
    tests: [
      { label: 'Found at index 3', input: 'binarySearch([1,3,5,7,9], 7)', expected: '3' },
      { label: 'Not found returns -1', input: 'binarySearch([1,3,5,7,9], 4)', expected: '-1' },
      { label: 'First element', input: 'binarySearch([2,4,6,8], 2)', expected: '0' },
    ],
    hints: ['Use two pointers: low and high', 'Compute mid = Math.floor((low+high)/2)', 'Narrow the window based on comparison with target'],
  },
  {
    label: 'Gradient Descent',
    code: `// 1D Gradient Descent
function gradientDescent(lr, steps) {
  // Minimize f(x) = (x - 3)^2
  let x = 0;  // starting point
  for (let i = 0; i < steps; i++) {
    const grad = 2 * (x - 3);  // f'(x) = 2(x-3)
    x = x - lr * grad;
    if (i < 5 || i === steps - 1) {
      console.log(\`step \${i}: x=\${x.toFixed(4)}, loss=\${((x-3)**2).toFixed(4)}\`);
    }
  }
  return x;
}

gradientDescent(0.1, 20);`,
    tests: [
      { label: 'Converges near 3', input: 'Math.abs(gradientDescent(0.1,50) - 3) < 0.01', expected: 'true' },
    ],
    hints: ['The gradient of f(x)=(x-3)² is f\'(x)=2(x-3)', 'Update rule: x = x - lr * gradient'],
  },
];

const PY_NOTE = `# Python execution is shown with expected output.
# Real Python runs in the browser via Pyodide (not yet loaded).
# Edit the code and see the expected output below.`;

// ── Main component ─────────────────────────────────────────────────────────────

export default function CodeSandbox({
  language: initLang = 'javascript',
  starterCode,
  title,
  description,
  testCases: initTests,
  hints: initHints,
}: CodeSandboxProps) {
  const [lang, setLang] = useState(initLang);
  const [activePreset, setActivePreset] = useState(0);
  const preset = JS_PRESETS[activePreset]!;
  const [code, setCode] = useState(starterCode ?? preset.code);
  const [result, setResult] = useState<RunResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [revealedHints, setRevealedHints] = useState(0);
  const [activeTab, setActiveTab] = useState<'output' | 'tests'>('output');
  const hints = initHints ?? preset.hints;

  // Update code when preset changes
  useEffect(() => { if (!starterCode) setCode(preset.code); }, [activePreset, preset.code, starterCode]);

  const run = useCallback(() => {
    if (lang === 'python') {
      setResult({ output: ['# Python output would appear here'], error: undefined });
      return;
    }
    setIsRunning(true);
    setTimeout(() => {
      const res = runJavaScript(code, initTests ?? preset.tests);
      setResult(res);
      setIsRunning(false);
      setActiveTab(res.testResults ? 'tests' : 'output');
    }, 50);
  }, [code, lang, initTests, preset.tests]);

  const testResults = result?.testResults;
  const passCount = testResults?.filter(t => t.passed).length ?? 0;
  const totalTests = testResults?.length ?? 0;

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-sf-teal">Code Sandbox</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title ?? preset.label}</h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Language toggle */}
          <div className="flex rounded-lg border border-sf-border overflow-hidden">
            {(['javascript', 'python'] as const).map(l => (
              <button key={l} onClick={() => setLang(l)}
                className={`px-3 py-1 text-xs font-medium transition-colors ${lang === l ? 'bg-sf-accent text-white' : 'text-sf-secondary hover:bg-sf-elevated'}`}>
                {l === 'javascript' ? 'JS' : 'Py'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-sf-border">
        {/* Editor side */}
        <div className="lg:col-span-3">
          {/* Preset tabs (JS only) */}
          {lang === 'javascript' && !starterCode && (
            <div className="flex gap-0 border-b border-sf-border bg-sf-elevated">
              {JS_PRESETS.map((p, i) => (
                <button key={i} onClick={() => { setActivePreset(i); setResult(null); }}
                  className={`px-4 py-2 text-xs font-medium transition-colors border-b-2 ${activePreset === i ? 'border-sf-accent text-sf-text' : 'border-transparent text-sf-secondary hover:text-sf-text'}`}>
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {description && (
            <p className="px-4 py-2 text-[12px] text-sf-secondary bg-sf-elevated border-b border-sf-border-sub">{description}</p>
          )}

          {/* Editor */}
          <CodeEditor value={lang === 'python' ? PY_NOTE + '\n\n' + (starterCode ?? '# Write Python here...') : code}
            onChange={v => { if (lang === 'javascript') setCode(v); }}
            language={lang} readOnly={lang === 'python'} />

          {/* Run bar */}
          <div className="flex items-center gap-3 px-4 py-2.5 border-t border-sf-border bg-sf-elevated">
            <button onClick={run} disabled={isRunning}
              className="flex items-center gap-2 h-8 px-4 rounded-lg bg-sf-success text-white text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
              {isRunning ? 'Running…' : 'Run Code'}
            </button>

            {result && !result.error && testResults && (
              <span className={`text-xs font-medium ${passCount === totalTests ? 'text-sf-success' : 'text-sf-coral'}`}>
                {passCount}/{totalTests} tests passing
              </span>
            )}
            {result?.error && (
              <span className="text-xs text-sf-coral">Runtime error</span>
            )}

            <div className="flex-1" />

            {hints.length > 0 && (
              <button onClick={() => setHintsOpen(h => !h)}
                className="flex items-center gap-1.5 text-xs text-sf-secondary hover:text-sf-accent transition-colors">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
                Hints {revealedHints > 0 && `(${revealedHints})`}
              </button>
            )}
          </div>

          {/* Hints drawer */}
          <AnimatePresence>
            {hintsOpen && hints.length > 0 && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-sf-border">
                <div className="px-4 py-3 bg-sf-bg space-y-2">
                  <p className="sf-label">Hints — reveal one at a time</p>
                  {hints.map((hint, i) => (
                    <div key={i}>
                      {i < revealedHints ? (
                        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                          className="flex items-start gap-2 text-[12px]">
                          <span className="text-sf-accent font-mono mt-0.5">{i + 1}.</span>
                          <span className="text-sf-secondary">{hint}</span>
                        </motion.div>
                      ) : i === revealedHints ? (
                        <button onClick={() => setRevealedHints(i + 1)}
                          className="text-xs text-sf-muted hover:text-sf-accent transition-colors border border-dashed border-sf-border rounded px-3 py-1">
                          Reveal hint {i + 1}…
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Output/Tests side */}
        <div className="lg:col-span-2 flex flex-col">
          <div className="flex border-b border-sf-border bg-sf-elevated">
            {(['output', 'tests'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-xs font-medium capitalize transition-colors border-b-2 ${activeTab === tab ? 'border-sf-accent text-sf-text' : 'border-transparent text-sf-secondary hover:text-sf-text'}`}>
                {tab}
                {tab === 'tests' && testResults && (
                  <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full ${passCount === totalTests ? 'bg-sf-success/20 text-sf-success' : 'bg-sf-coral/20 text-sf-coral'}`}>
                    {passCount}/{totalTests}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 p-3 overflow-auto min-h-[200px]">
            {activeTab === 'output' ? (
              result ? (
                <div className="space-y-1">
                  {result.error && (
                    <div className="flex items-start gap-2 text-sf-coral text-[12px] font-mono bg-sf-coral/5 rounded px-2 py-1.5">
                      <span className="font-bold shrink-0">✗</span>
                      <span className="whitespace-pre-wrap break-all">{result.error}</span>
                    </div>
                  )}
                  {result.output.map((line, i) => (
                    <div key={i} className="text-[12px] font-mono text-sf-text whitespace-pre-wrap break-all">{line}</div>
                  ))}
                  {result.output.length === 0 && !result.error && (
                    <p className="text-[12px] text-sf-muted">No output. Did you forget console.log?</p>
                  )}
                </div>
              ) : (
                <p className="text-[12px] text-sf-muted">Click &ldquo;Run Code&rdquo; to see output here.</p>
              )
            ) : (
              <div className="space-y-2">
                {(initTests ?? preset.tests).map((tc, i) => {
                  const res = testResults?.[i];
                  return (
                    <div key={i} className={`rounded-lg border px-3 py-2 ${res?.passed ? 'border-sf-success/30 bg-sf-success/5' : res ? 'border-sf-coral/30 bg-sf-coral/5' : 'border-sf-border bg-sf-elevated'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-mono ${res?.passed ? 'text-sf-success' : res ? 'text-sf-coral' : 'text-sf-muted'}`}>
                          {res?.passed ? '✓' : res ? '✗' : '○'}
                        </span>
                        <span className="text-[11px] text-sf-text">{tc.label}</span>
                      </div>
                      <div className="text-[10px] font-mono text-sf-muted">
                        Expected: <span className="text-sf-text">{tc.expected}</span>
                        {res && !res.passed && res.got && (
                          <span className="ml-3">Got: <span className="text-sf-coral">{res.got}</span></span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {!testResults && <p className="text-[12px] text-sf-muted">Run your code to check the tests.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
