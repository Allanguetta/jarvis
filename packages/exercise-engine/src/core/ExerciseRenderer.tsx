'use client';

import React from 'react';
import type { ExercisePlugin } from '../types/plugin.js';
import type { ExerciseDefinition, RunnerState } from '../types/exercise.js';
import type { ScoreBreakdown } from '../types/scoring.js';
import { HintSystem } from './HintSystem.js';

interface ExerciseRendererProps<TConfig, TAnswer> {
  plugin: ExercisePlugin<TConfig, TAnswer>;
  definition: ExerciseDefinition<TConfig>;
  state: RunnerState<TAnswer>;
  scoreBreakdown: ScoreBreakdown | null;
  onAnswerChange: (answer: TAnswer) => void;
  onSubmit: () => void;
  onRequestHint: () => void;
  onReset: () => void;
}

const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Beginner',
  2: 'Easy',
  3: 'Intermediate',
  4: 'Hard',
  5: 'Expert',
};

export function ExerciseRenderer<TConfig, TAnswer>({
  plugin,
  definition,
  state,
  scoreBreakdown,
  onAnswerChange,
  onSubmit,
  onRequestHint,
  onReset,
}: ExerciseRendererProps<TConfig, TAnswer>) {
  const { exerciseState, attemptsUsed, hintsUsed, hintsRevealed, lastResult } = state;
  const isComplete = exerciseState === 'complete';
  const isSubmitted = exerciseState === 'submitted';
  const isReadOnly = isComplete || (isSubmitted && lastResult !== null && lastResult.passed);
  const canSubmit = exerciseState === 'active' && state.currentAnswer !== null;
  const canRetry =
    isSubmitted &&
    !isComplete &&
    !lastResult?.passed &&
    attemptsUsed < definition.multiAttempt.maxAttempts;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="sf-label text-sf-accent">{plugin.displayName}</span>
            <span className="text-sf-border">·</span>
            <span className="sf-label">{DIFFICULTY_LABELS[definition.metadata.difficulty]}</span>
            <span className="text-sf-border">·</span>
            <span className="sf-label">~{definition.metadata.estimatedMinutes}m</span>
          </div>
          <h2 className="text-[17px] font-semibold text-sf-text leading-snug">
            {definition.title}
          </h2>
        </div>

        {/* Attempt counter */}
        {definition.multiAttempt.maxAttempts > 1 && (
          <div className="sf-label text-right shrink-0">
            <div>Attempt</div>
            <div className="text-sf-text text-sm font-semibold">
              {attemptsUsed}/{definition.multiAttempt.maxAttempts}
            </div>
          </div>
        )}
      </div>

      {/* Instructions */}
      <p className="text-[13px] text-sf-secondary leading-relaxed">
        {definition.instructions}
      </p>

      {/* Plugin renderer */}
      <div className="relative">
        <plugin.Renderer
          definition={definition}
          state={state}
          onAnswerChange={onAnswerChange}
          onSubmit={onSubmit}
          onRequestHint={onRequestHint}
          isReadOnly={isReadOnly}
        />
      </div>

      {/* Hints */}
      {definition.hints.length > 0 && exerciseState === 'active' && (
        <HintSystem
          hints={definition.hints}
          hintsRevealed={hintsRevealed}
          maxHints={3}
          onRequestHint={onRequestHint}
          disabled={exerciseState !== 'active'}
        />
      )}

      {/* Result feedback */}
      {(isSubmitted || isComplete) && lastResult && scoreBreakdown && (
        <div
          className={`rounded-xl border p-4 ${
            lastResult.passed
              ? 'bg-sf-success/8 border-sf-success/20'
              : 'bg-sf-coral/8 border-sf-coral/20'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {lastResult.passed ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sf-success">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sf-coral">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              )}
              <span className={`text-sm font-semibold ${lastResult.passed ? 'text-sf-success' : 'text-sf-coral'}`}>
                {lastResult.passed ? 'Correct!' : 'Not quite'}
              </span>
            </div>
            <div className="text-right">
              <span className="sf-label">Score</span>
              <div className="text-sm font-bold text-sf-text">
                {scoreBreakdown.finalScore}/{scoreBreakdown.maxScore}
              </div>
            </div>
          </div>

          <p className="text-[13px] text-sf-secondary leading-relaxed">{lastResult.feedback}</p>

          {/* Score breakdown detail */}
          {(scoreBreakdown.hintPenalty > 0 || scoreBreakdown.attemptPenalty > 0) && (
            <div className="mt-2 pt-2 border-t border-current/10 flex gap-4">
              {scoreBreakdown.hintPenalty > 0 && (
                <span className="sf-label text-sf-muted">−{scoreBreakdown.hintPenalty} hint penalty</span>
              )}
              {scoreBreakdown.attemptPenalty > 0 && (
                <span className="sf-label text-sf-muted">−{scoreBreakdown.attemptPenalty} retry penalty</span>
              )}
            </div>
          )}

          {/* Per-item breakdown */}
          {lastResult.breakdown && lastResult.breakdown.length > 1 && (
            <div className="mt-2 pt-2 border-t border-current/10 space-y-1">
              {lastResult.breakdown.map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-xs">
                  <span className={item.correct ? 'text-sf-success' : 'text-sf-coral'}>
                    {item.correct ? '✓' : '✗'}
                  </span>
                  <span className="text-sf-secondary flex-1">{item.label}</span>
                  <span className="sf-label">{item.points}pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {exerciseState === 'active' && (
          <button
            onClick={onSubmit}
            disabled={!canSubmit}
            className="flex-1 h-9 rounded-lg bg-sf-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Submit Answer
          </button>
        )}

        {canRetry && (
          <button
            onClick={onReset}
            className="flex-1 h-9 rounded-lg border border-sf-border text-sf-text text-sm hover:bg-sf-elevated transition-colors"
          >
            Try Again
          </button>
        )}

        {isComplete && (
          <div className="flex-1 h-9 rounded-lg bg-sf-success/10 border border-sf-success/20 flex items-center justify-center text-sf-success text-sm font-medium">
            Completed ·  {scoreBreakdown?.percentageScore}%
          </div>
        )}
      </div>
    </div>
  );
}
