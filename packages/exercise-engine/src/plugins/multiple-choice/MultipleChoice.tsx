'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { MultipleChoiceConfig, MultipleChoiceAnswer } from '../../schemas/plugins/multiple-choice.schema.js';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function MultipleChoiceRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<MultipleChoiceConfig, MultipleChoiceAnswer>) {
  const { config } = definition;
  const selected = (state.currentAnswer?.selectedOptionIds ?? []);

  const displayOptions = useMemo(
    () => (config.shuffleOptions ? shuffle(config.options) : config.options),
    [config.options, config.shuffleOptions],
  );

  const toggle = (id: string) => {
    if (isReadOnly) return;
    if (!config.allowMultiple) {
      onAnswerChange({ selectedOptionIds: [id] });
    } else {
      const next = selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id];
      onAnswerChange({ selectedOptionIds: next });
    }
  };

  const isCorrect = (id: string) =>
    state.lastResult !== null && config.correctOptionIds.includes(id);
  const isWrong = (id: string) =>
    state.lastResult !== null &&
    selected.includes(id) &&
    !config.correctOptionIds.includes(id);

  return (
    <div className="space-y-2">
      {config.allowMultiple && (
        <p className="text-xs text-sf-muted mb-1">Select all that apply.</p>
      )}
      {displayOptions.map((opt) => {
        const isSelected = selected.includes(opt.id);
        const correct = isCorrect(opt.id);
        const wrong = isWrong(opt.id);

        let borderClass = 'border-sf-border hover:border-sf-accent/40';
        let bgClass = 'bg-sf-surface';
        if (isSelected && !state.lastResult) {
          borderClass = 'border-sf-accent';
          bgClass = 'bg-sf-accent-light';
        }
        if (correct) {
          borderClass = 'border-sf-success';
          bgClass = 'bg-sf-success/8';
        }
        if (wrong) {
          borderClass = 'border-sf-coral';
          bgClass = 'bg-sf-coral/8';
        }

        return (
          <button
            key={opt.id}
            onClick={() => toggle(opt.id)}
            disabled={isReadOnly}
            className={`w-full flex items-start gap-3 px-3.5 py-3 rounded-lg border transition-all text-left ${borderClass} ${bgClass} disabled:cursor-default`}
          >
            {/* Check indicator */}
            <span
              className={`mt-0.5 shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                isSelected
                  ? 'border-sf-accent bg-sf-accent'
                  : correct
                    ? 'border-sf-success bg-sf-success'
                    : wrong
                      ? 'border-sf-coral bg-sf-coral'
                      : 'border-sf-border'
              }`}
            >
              {(isSelected || correct) && (
                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </span>
            <div className="flex-1">
              <span className="text-sm text-sf-text">{opt.text}</span>
              {/* Show explanation after submission */}
              {state.lastResult && opt.explanation && (
                <p className="mt-1 text-xs text-sf-secondary">{opt.explanation}</p>
              )}
            </div>
            {opt.imageUrl && (
              <img src={opt.imageUrl} alt={opt.text} className="w-16 h-16 object-cover rounded" />
            )}
          </button>
        );
      })}
    </div>
  );
}
