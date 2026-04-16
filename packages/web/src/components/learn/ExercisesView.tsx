'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { registerDefaults, ExerciseRunner } from '@studyforge/exercise-engine';
import type { ExerciseResult, ScoreBreakdown } from '@studyforge/exercise-engine';

// Register exercise plugins only when this component loads
registerDefaults();

export default function ExercisesView({ topicId, courseId, onBack }: { topicId: string; courseId: string; onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [exerciseGroups, setExerciseGroups] = useState<Array<{ conceptId: string; conceptTitle: string; exercises: any[] }>>([]);
  const [currentGroupIdx, setCurrentGroupIdx] = useState(0);
  const [currentExIdx, setCurrentExIdx] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [totalXP, setTotalXP] = useState(0);

  useEffect(() => {
    setLoading(true);
    api.getTopicExercises(topicId).then((data) => {
      setExerciseGroups(data.results || []);
      setCurrentGroupIdx(0);
      setCurrentExIdx(0);
      setCompleted(new Set());
      setTotalXP(0);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [topicId]);

  const allExercises = exerciseGroups.flatMap(g => g.exercises.map(ex => ({ ...ex, conceptId: g.conceptId, conceptTitle: g.conceptTitle })));
  const flatIdx = exerciseGroups.slice(0, currentGroupIdx).reduce((sum, g) => sum + g.exercises.length, 0) + currentExIdx;
  const currentEx = allExercises[flatIdx];
  const totalEx = allExercises.length;
  const allDone = completed.size >= totalEx && totalEx > 0;

  const handleComplete = async (result: ExerciseResult, breakdown: ScoreBreakdown) => {
    if (!currentEx) return;
    setCompleted(prev => new Set(prev).add(currentEx.id));
    try {
      const res = await api.completeExercise({
        conceptId: currentEx.conceptId,
        courseId,
        exerciseId: currentEx.id,
        passed: result.passed,
        finalScore: breakdown.finalScore,
        maxScore: breakdown.maxScore,
      });
      if (res.xpEarned) setTotalXP(prev => prev + res.xpEarned);
    } catch { /* non-fatal */ }
  };

  const handleNext = () => {
    if (flatIdx + 1 < totalEx) {
      let remaining = flatIdx + 1;
      for (let gi = 0; gi < exerciseGroups.length; gi++) {
        if (remaining < exerciseGroups[gi].exercises.length) {
          setCurrentGroupIdx(gi);
          setCurrentExIdx(remaining);
          return;
        }
        remaining -= exerciseGroups[gi].exercises.length;
      }
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="w-10 h-10 border-2 border-sf-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-sf-muted">Generating exercises for this section...</p>
        <p className="text-xs text-sf-muted/60 mt-1">AI is crafting personalized practice problems</p>
      </div>
    );
  }

  if (totalEx === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="w-16 h-16 rounded-2xl bg-sf-elevated border border-sf-border flex items-center justify-center mx-auto mb-4">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-muted">
            <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
          </svg>
        </div>
        <p className="text-sm text-sf-text mb-1">No exercises available yet</p>
        <p className="text-xs text-sf-muted mb-4">Complete some lessons first, then come back to practice</p>
        <button onClick={onBack} className="px-5 py-2 bg-sf-accent text-white text-sm font-medium rounded-xl hover:bg-sf-accent/90 transition-colors">
          Back to Path
        </button>
      </div>
    );
  }

  if (allDone) {
    const passedCount = completed.size;
    return (
      <div className="max-w-lg mx-auto text-center py-12 animate-fade-in-up">
        <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-5">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400"><path d="M20 6 9 17l-5-5" /></svg>
        </div>
        <h2 className="text-xl font-bold text-sf-text mb-1">Exercises Complete!</h2>
        <p className="text-sm text-sf-secondary mb-2">{passedCount} of {totalEx} exercises completed</p>
        {totalXP > 0 && (
          <p className="text-sm text-amber-400 font-medium mb-6">+{totalXP} XP earned</p>
        )}
        <div className="flex gap-3 justify-center">
          <button onClick={onBack} className="px-6 py-2.5 bg-sf-accent text-white text-sm font-semibold rounded-xl hover:bg-sf-accent/90 transition-all">
            Back to Path
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-sf-muted font-medium">{flatIdx + 1} of {totalEx}</span>
          <span className="text-[11px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full">{completed.size} done</span>
          {totalXP > 0 && <span className="text-[11px] text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded-full">+{totalXP} XP</span>}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-sf-border rounded-full mb-6 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-sf-accent to-emerald-500 rounded-full transition-all duration-500"
          style={{ width: `${(completed.size / totalEx) * 100}%` }}
        />
      </div>

      {/* Concept label */}
      {currentEx && (
        <p className="text-[11px] text-sf-muted font-medium uppercase tracking-wider mb-4">{currentEx.conceptTitle}</p>
      )}

      {/* Exercise Runner */}
      {currentEx && (
        <div key={currentEx.id} className="bg-sf-card border border-sf-border rounded-2xl p-6 mb-6">
          <ExerciseRunner
            definition={currentEx}
            onComplete={handleComplete}
            autoStart
          />
        </div>
      )}

      {/* Next button (after completing current) */}
      {currentEx && completed.has(currentEx.id) && flatIdx + 1 < totalEx && (
        <div className="flex justify-center animate-fade-in-up">
          <button
            onClick={handleNext}
            className="px-6 py-2.5 bg-sf-accent text-white text-sm font-semibold rounded-xl hover:bg-sf-accent/90 transition-all flex items-center gap-2"
          >
            Next Exercise
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
