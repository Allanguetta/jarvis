'use client';

import React, { useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { FillInBlankConfig, FillInBlankAnswer } from '../../schemas/plugins/fill-in-blank.schema.js';

/**
 * Splits the template at {{blankId}} tokens and returns segments
 * alternating between text and blank IDs.
 */
function parseTemplate(template: string): Array<{ kind: 'text' | 'blank'; content: string }> {
  const parts: Array<{ kind: 'text' | 'blank'; content: string }> = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ kind: 'text', content: template.slice(lastIndex, match.index) });
    }
    parts.push({ kind: 'blank', content: match[1]! });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < template.length) {
    parts.push({ kind: 'text', content: template.slice(lastIndex) });
  }

  return parts;
}

export function FillInBlankRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<FillInBlankConfig, FillInBlankAnswer>) {
  const { config } = definition;
  const values = state.currentAnswer?.values ?? {};

  const parts = parseTemplate(config.template);

  const handleChange = (blankId: string, value: string) => {
    onAnswerChange({ values: { ...values, [blankId]: value } });
  };

  const getBlankStatus = (blankId: string) => {
    if (!state.lastResult) return 'neutral';
    const item = state.lastResult.breakdown?.find((b) => b.id === blankId);
    return item?.correct ? 'correct' : 'wrong';
  };

  const getCorrectAnswer = (blankId: string) => {
    return config.blanks.find((b) => b.id === blankId)?.acceptedAnswers[0] ?? '';
  };

  return (
    <div className="bg-sf-surface rounded-xl border border-sf-border p-5">
      <div className="text-[15px] text-sf-text leading-loose font-mono">
        {parts.map((part, i) => {
          if (part.kind === 'text') {
            return <span key={i}>{part.content}</span>;
          }

          const blankId = part.content;
          const status = getBlankStatus(blankId);
          const blank = config.blanks.find((b) => b.id === blankId);
          const widthClass = 'w-32';

          return (
            <span key={i} className="inline-flex flex-col items-center mx-1 align-middle">
              <input
                type="text"
                value={values[blankId] ?? ''}
                onChange={(e) => handleChange(blankId, e.target.value)}
                disabled={isReadOnly}
                placeholder="..."
                list={blank?.suggestions ? `suggestions-${blankId}` : undefined}
                className={`${widthClass} h-8 px-2.5 rounded-lg border text-sm text-center font-medium transition-colors
                  ${status === 'correct' ? 'border-sf-success bg-sf-success/10 text-sf-success' :
                    status === 'wrong' ? 'border-sf-coral bg-sf-coral/10 text-sf-coral' :
                    'border-sf-border bg-sf-bg focus:border-sf-accent focus:outline-none focus:ring-1 focus:ring-sf-accent/20'
                  }
                  disabled:cursor-default`}
              />
              {blank?.suggestions && (
                <datalist id={`suggestions-${blankId}`}>
                  {blank.suggestions.map((s) => <option key={s} value={s} />)}
                </datalist>
              )}
              {state.lastResult && status === 'wrong' && (
                <span className="text-xs text-sf-muted mt-0.5">→ {getCorrectAnswer(blankId)}</span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
