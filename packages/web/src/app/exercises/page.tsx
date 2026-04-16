'use client';

import React, { useEffect, useState } from 'react';
import { registerDefaults, listRegisteredTypes, resolvePlugin } from '@studyforge/exercise-engine';
import type { ExercisePlugin, ExerciseType } from '@studyforge/exercise-engine';
import { ExerciseRunner } from '@studyforge/exercise-engine';
import type { ExerciseResult, ScoreBreakdown } from '@studyforge/exercise-engine';

// Register all plugins on load
registerDefaults();

const TYPE_ICONS: Record<string, string> = {
  'multiple-choice': '◉',
  'drag-and-drop': '⇄',
  'fill-in-blank': '▭',
  'code-challenge': '</>',
  'math-input': '∑',
  'diagram-builder': '⬡',
  'peer-review': '⋮⋮',
  'interactive-proof': '∴',
  'data-analysis': '📊',
  'simulation': '▶',
};

interface SessionScore {
  exerciseId: string;
  title: string;
  type: string;
  score: number;
  passed: boolean;
}

export default function ExercisesPage() {
  const [types, setTypes] = useState<ExerciseType[]>([]);
  const [activeType, setActiveType] = useState<ExerciseType | null>(null);
  const [activeSampleIndex, setActiveSampleIndex] = useState(0);
  const [sessionScores, setSessionScores] = useState<SessionScore[]>([]);
  const [showSession, setShowSession] = useState(false);

  useEffect(() => {
    const registered = listRegisteredTypes();
    setTypes(registered);
    if (registered.length > 0) setActiveType(registered[0]!);
  }, []);

  const activePlugin = activeType ? resolvePlugin(activeType) : null;
  const activeSample = activePlugin?.samples[activeSampleIndex] ?? null;

  const handleComplete = (result: ExerciseResult, breakdown: ScoreBreakdown) => {
    if (!activeSample || !activePlugin) return;
    setSessionScores((prev) => {
      const existing = prev.findIndex((s) => s.exerciseId === activeSample.id);
      const entry: SessionScore = {
        exerciseId: activeSample.id,
        title: activeSample.title,
        type: activePlugin.displayName,
        score: breakdown.percentageScore,
        passed: breakdown.passed,
      };
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = entry;
        return next;
      }
      return [...prev, entry];
    });
  };

  const aggregateScore =
    sessionScores.length > 0
      ? Math.round(sessionScores.reduce((s, e) => s + e.score, 0) / sessionScores.length)
      : null;

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-sf-border bg-sf-surface flex flex-col">
        <div className="px-4 py-3 border-b border-sf-border">
          <h1 className="text-sm font-semibold text-sf-text">Exercise Engine</h1>
          <p className="text-xs text-sf-muted mt-0.5">10 exercise types</p>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {types.map((type) => {
            const plugin = resolvePlugin(type);
            const completed = sessionScores.find((s) => s.exerciseId.startsWith(type) || plugin.samples.some((sam) => sam.id === s.exerciseId));
            return (
              <button
                key={type}
                onClick={() => { setActiveType(type); setActiveSampleIndex(0); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors
                  ${activeType === type
                    ? 'bg-sf-accent-light text-sf-accent'
                    : 'text-sf-secondary hover:bg-sf-elevated hover:text-sf-text'}`}
              >
                <span className="text-sm w-5 text-center font-mono">{TYPE_ICONS[type] ?? '○'}</span>
                <span className="text-xs font-medium truncate flex-1">{plugin.displayName}</span>
                {completed && (
                  <span className="w-1.5 h-1.5 rounded-full bg-sf-success shrink-0" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Session summary button */}
        {sessionScores.length > 0 && (
          <div className="border-t border-sf-border p-3">
            <button
              onClick={() => setShowSession(true)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-sf-accent-light border border-sf-accent/20 text-sf-accent text-xs font-medium hover:bg-sf-accent/15 transition-colors"
            >
              <span>Session Score</span>
              <span className="font-bold">{aggregateScore}%</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {activePlugin && activeSample ? (
          <div className="max-w-2xl mx-auto px-6 py-6">
            {/* Sample picker */}
            <div className="flex gap-1.5 mb-5">
              {activePlugin.samples.map((sample, i) => (
                <button
                  key={sample.id}
                  onClick={() => setActiveSampleIndex(i)}
                  className={`h-7 px-3 rounded-full text-xs font-medium transition-colors
                    ${activeSampleIndex === i
                      ? 'bg-sf-accent text-white'
                      : 'border border-sf-border text-sf-secondary hover:border-sf-accent/40 hover:text-sf-accent'}`}
                >
                  {i + 1}. {sample.title.length > 24 ? sample.title.slice(0, 24) + '…' : sample.title}
                </button>
              ))}
            </div>

            {/* Exercise runner — keyed to re-mount on sample change */}
            <div className="rounded-2xl border border-sf-border bg-sf-card p-6 shadow-sm">
              <ExerciseRunner
                key={`${activeType}-${activeSampleIndex}`}
                definition={activeSample as never}
                onComplete={handleComplete}
                autoStart
              />
            </div>

            {/* Plugin description */}
            <div className="mt-4 px-1">
              <p className="text-xs text-sf-muted">{activePlugin.description}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-sf-muted">Select an exercise type from the sidebar.</p>
          </div>
        )}
      </main>

      {/* Session summary modal */}
      {showSession && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-sf-card rounded-2xl border border-sf-border shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-sf-text">Session Summary</h2>
              <button onClick={() => setShowSession(false)} className="text-sf-muted hover:text-sf-text transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Aggregate */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-sf-elevated mb-4">
              <div className="text-3xl font-bold text-sf-accent">{aggregateScore}%</div>
              <div>
                <p className="text-sm font-medium text-sf-text">Average Score</p>
                <p className="text-xs text-sf-muted">{sessionScores.length} exercise{sessionScores.length !== 1 ? 's' : ''} completed</p>
              </div>
            </div>

            {/* Per-exercise */}
            <div className="space-y-2">
              {sessionScores.map((entry) => (
                <div key={entry.exerciseId} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-sf-surface border border-sf-border">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${entry.passed ? 'bg-sf-success' : 'bg-sf-coral'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-sf-text truncate">{entry.title}</p>
                    <p className="text-[10px] text-sf-muted">{entry.type}</p>
                  </div>
                  <span className={`text-sm font-bold ${entry.passed ? 'text-sf-success' : 'text-sf-coral'}`}>
                    {entry.score}%
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => { setSessionScores([]); setShowSession(false); }}
              className="mt-4 w-full h-9 rounded-xl border border-sf-border text-sm text-sf-secondary hover:text-sf-coral hover:border-sf-coral/30 transition-colors"
            >
              Reset Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
