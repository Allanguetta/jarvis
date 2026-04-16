'use client';

import React from 'react';
import type { HintContent } from '../types/exercise.js';

interface HintSystemProps {
  hints: HintContent[];
  hintsRevealed: HintContent[];
  maxHints: number;
  onRequestHint: () => void;
  disabled?: boolean;
}

const LEVEL_LABELS: Record<number, string> = {
  0: 'Nudge',
  1: 'Approach',
  2: 'Near-Solution',
};

const LEVEL_COLORS: Record<number, string> = {
  0: 'bg-sf-accent-light border-sf-accent/20 text-sf-accent',
  1: 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/20 dark:border-amber-700/30 dark:text-amber-400',
  2: 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-900/20 dark:border-orange-700/30 dark:text-orange-400',
};

export function HintSystem({
  hints,
  hintsRevealed,
  maxHints,
  onRequestHint,
  disabled = false,
}: HintSystemProps) {
  const canRequestMore = hintsRevealed.length < maxHints && hintsRevealed.length < hints.length;

  if (hints.length === 0) return null;

  return (
    <div className="space-y-2">
      {hintsRevealed.map((hint, i) => (
        <div
          key={i}
          className={`rounded-lg border px-3.5 py-2.5 text-sm animate-fade-in ${LEVEL_COLORS[hint.level] ?? LEVEL_COLORS[0]}`}
        >
          <div className="flex items-center gap-1.5 mb-1">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            <span className="sf-label" style={{ letterSpacing: '1px' }}>
              Hint {i + 1} — {LEVEL_LABELS[hint.level]}
            </span>
          </div>
          <p className="leading-relaxed">{hint.text}</p>
          {hint.latex && (
            <div className="mt-1.5 font-mono text-xs opacity-80">
              <code>{hint.latex}</code>
            </div>
          )}
        </div>
      ))}

      {canRequestMore && (
        <button
          onClick={onRequestHint}
          disabled={disabled}
          className="flex items-center gap-1.5 text-xs text-sf-muted hover:text-sf-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          Request hint {hintsRevealed.length + 1}/{Math.min(maxHints, hints.length)}
          {hintsRevealed.length > 0 && (
            <span className="ml-1 opacity-60">(-{5}% score)</span>
          )}
        </button>
      )}
    </div>
  );
}
