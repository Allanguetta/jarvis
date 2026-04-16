'use client';

import React, { useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { CodeChallengeConfig, CodeChallengeAnswer } from '../../schemas/plugins/code-challenge.schema.js';
import { runTestCases } from './grader.js';
import type { TestCaseResult } from '../../schemas/plugins/code-challenge.schema.js';

export function CodeChallengeRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<CodeChallengeConfig, CodeChallengeAnswer>) {
  const { config } = definition;
  const code = state.currentAnswer?.code ?? config.starterCode;
  const [testResults, setTestResults] = useState<TestCaseResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const handleCodeChange = (newCode: string) => {
    if (isReadOnly) return;
    onAnswerChange({ code: newCode });
  };

  const handleRun = () => {
    setIsRunning(true);
    try {
      const results = runTestCases(config, code);
      setTestResults(results);
    } finally {
      setIsRunning(false);
    }
  };

  const visibleTestCases = config.testCases.filter((tc) => !tc.isHidden);

  return (
    <div className="space-y-3">
      {/* Editor */}
      <div className="rounded-xl border border-sf-border overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 bg-sf-elevated border-b border-sf-border">
          <div className="flex items-center gap-2">
            <span className="sf-label">
              {config.language === 'javascript' ? 'JavaScript' : 'Python'}
            </span>
          </div>
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-400/60" />
            <span className="w-3 h-3 rounded-full bg-yellow-400/60" />
            <span className="w-3 h-3 rounded-full bg-green-400/60" />
          </div>
        </div>
        <textarea
          value={code}
          onChange={(e) => handleCodeChange(e.target.value)}
          disabled={isReadOnly}
          spellCheck={false}
          className="w-full min-h-[200px] p-4 bg-sf-bg font-mono text-sm text-sf-text resize-y focus:outline-none disabled:opacity-70 disabled:cursor-default leading-relaxed"
          style={{ tabSize: 2 }}
        />
      </div>

      {/* Test cases */}
      {visibleTestCases.length > 0 && (
        <div className="rounded-xl border border-sf-border overflow-hidden">
          <div className="px-4 py-2 bg-sf-elevated border-b border-sf-border sf-label">
            Test Cases
          </div>
          <div className="divide-y divide-sf-border-sub">
            {visibleTestCases.map((tc) => {
              const result = testResults.find((r) => r.id === tc.id);
              return (
                <div key={tc.id} className="px-4 py-2.5 flex items-start gap-3">
                  <span className={`mt-0.5 shrink-0 text-xs font-mono ${
                    result?.passed ? 'text-sf-success' : result ? 'text-sf-coral' : 'text-sf-muted'
                  }`}>
                    {result?.passed ? '✓' : result ? '✗' : '○'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-sf-secondary mb-1">{tc.description}</p>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      <div>
                        <span className="sf-label">Input</span>
                        <div className="mt-0.5 px-2 py-1 rounded bg-sf-bg text-sf-text">{tc.input || '(none)'}</div>
                      </div>
                      <div>
                        <span className="sf-label">Expected</span>
                        <div className="mt-0.5 px-2 py-1 rounded bg-sf-bg text-sf-text">{tc.expectedOutput}</div>
                      </div>
                    </div>
                    {result && !result.passed && result.actualOutput && (
                      <div className="mt-1 text-xs font-mono">
                        <span className="sf-label">Got</span>
                        <div className="mt-0.5 px-2 py-1 rounded bg-sf-coral/10 text-sf-coral">{result.actualOutput}</div>
                      </div>
                    )}
                    {result?.error && (
                      <div className="mt-1 px-2 py-1 rounded bg-sf-coral/10 text-sf-coral text-xs font-mono">{result.error}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Run button */}
      {!isReadOnly && (
        <button
          onClick={handleRun}
          disabled={isRunning}
          className="flex items-center gap-2 h-8 px-4 rounded-lg border border-sf-border bg-sf-surface text-sm text-sf-secondary hover:text-sf-accent hover:border-sf-accent/40 transition-colors disabled:opacity-40"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          {isRunning ? 'Running...' : 'Run Tests'}
        </button>
      )}
    </div>
  );
}
