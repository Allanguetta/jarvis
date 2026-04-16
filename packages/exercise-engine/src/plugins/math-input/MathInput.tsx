'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { MathInputConfig, MathInputAnswer } from '../../schemas/plugins/math-input.schema.js';

// KaTeX is loaded dynamically to avoid SSR issues
let katexLoaded = false;
let katexRenderToString: ((latex: string, opts: object) => string) | null = null;

async function loadKaTeX() {
  if (katexLoaded) return;
  try {
    const katex = await import('katex');
    katexRenderToString = katex.default.renderToString;
    katexLoaded = true;
  } catch {
    // KaTeX not available — fallback to plain text
  }
}

function KaTeXDisplay({ latex, isBlock = false }: { latex: string; isBlock?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [html, setHtml] = useState<string>('');

  useEffect(() => {
    loadKaTeX().then(() => {
      if (katexRenderToString && ref.current) {
        try {
          const rendered = katexRenderToString(latex, {
            throwOnError: false,
            displayMode: isBlock,
          });
          setHtml(rendered);
        } catch {
          setHtml(latex);
        }
      }
    });
  }, [latex, isBlock]);

  if (!html) {
    return <code className="font-mono text-sf-accent text-sm">{latex}</code>;
  }

  return (
    <span
      ref={ref}
      dangerouslySetInnerHTML={{ __html: html }}
      className="katex-container"
    />
  );
}

export function MathInputRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<MathInputConfig, MathInputAnswer>) {
  const { config } = definition;
  const latex = state.currentAnswer?.latex ?? '';

  const handleChange = (value: string) => {
    if (isReadOnly) return;
    onAnswerChange({ latex: value });
  };

  const isCorrect = state.lastResult?.passed;

  return (
    <div className="space-y-4">
      {/* Problem */}
      <div className="rounded-xl border border-sf-border bg-sf-surface p-5 text-center">
        <KaTeXDisplay latex={config.problemLatex} isBlock />
      </div>

      {/* Input area */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="sf-label">Your Answer (LaTeX)</label>
          {latex && (
            <div className="flex-1 px-3 py-1.5 rounded-lg bg-sf-surface border border-sf-border-sub text-sm">
              <KaTeXDisplay latex={latex} />
            </div>
          )}
        </div>
        <div className="relative">
          <input
            type="text"
            value={latex}
            onChange={(e) => handleChange(e.target.value)}
            disabled={isReadOnly}
            placeholder="e.g. \frac{x^2 + 1}{2}"
            className={`w-full h-10 px-3.5 rounded-xl border font-mono text-sm transition-colors focus:outline-none focus:ring-1
              ${isCorrect === true ? 'border-sf-success bg-sf-success/8 focus:ring-sf-success/20' :
                isCorrect === false ? 'border-sf-coral bg-sf-coral/8 focus:ring-sf-coral/20' :
                'border-sf-border bg-sf-surface focus:border-sf-accent focus:ring-sf-accent/20'}
              disabled:opacity-60 disabled:cursor-default`}
          />
        </div>
        <p className="text-xs text-sf-muted">
          Enter your answer as LaTeX. Use <code className="font-mono text-sf-accent">\frac{'{'}a{'}'}{'{'}b{'}'}</code> for fractions,{' '}
          <code className="font-mono text-sf-accent">x^2</code> for powers.
        </p>
      </div>

      {/* Correct answer reveal */}
      {state.lastResult && !state.lastResult.passed && (
        <div className="rounded-lg border border-sf-border bg-sf-surface p-3 text-sm">
          <span className="sf-label block mb-1">Correct Answer</span>
          <KaTeXDisplay latex={config.expectedLatex} isBlock />
        </div>
      )}
    </div>
  );
}
