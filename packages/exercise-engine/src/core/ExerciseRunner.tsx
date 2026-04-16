'use client';

import React, { useCallback, useEffect, useReducer, useRef } from 'react';
import type { ExerciseDefinition, ExerciseResult, HintContent, RunnerState } from '../types/exercise.js';
import type { ScoreBreakdown } from '../types/scoring.js';
import { resolvePlugin } from '../registry/plugin-registry.js';
import { ExerciseRenderer } from './ExerciseRenderer.js';
import { gradeAttempt } from './ScoringEngine.js';
import { AnalyticsTracker } from '../analytics/tracker.js';

// ─── State machine ────────────────────────────────────────────────────────────

type Action<TAnswer> =
  | { type: 'START' }
  | { type: 'SET_ANSWER'; answer: TAnswer }
  | { type: 'SUBMIT'; result: ExerciseResult; breakdown: ScoreBreakdown }
  | { type: 'REQUEST_HINT'; hint: HintContent }
  | { type: 'RESET' }
  | { type: 'TICK'; elapsed: number };

function makeInitialState<TAnswer>(sessionId: string): RunnerState<TAnswer> {
  return {
    exerciseState: 'idle',
    currentAnswer: null,
    attemptsUsed: 0,
    hintsUsed: 0,
    hintsRevealed: [],
    lastResult: null,
    elapsedMs: 0,
    sessionId,
  };
}

function reducer<TAnswer>(
  state: RunnerState<TAnswer>,
  action: Action<TAnswer>,
): RunnerState<TAnswer> {
  switch (action.type) {
    case 'START':
      return { ...state, exerciseState: 'active' };
    case 'SET_ANSWER':
      return { ...state, currentAnswer: action.answer };
    case 'SUBMIT': {
      const newAttempts = state.attemptsUsed + 1;
      const isComplete = action.result.passed;
      return {
        ...state,
        exerciseState: isComplete ? 'complete' : 'submitted',
        attemptsUsed: newAttempts,
        lastResult: action.result,
      };
    }
    case 'REQUEST_HINT':
      return {
        ...state,
        hintsUsed: state.hintsUsed + 1,
        hintsRevealed: [...state.hintsRevealed, action.hint],
      };
    case 'RESET':
      return {
        ...state,
        exerciseState: 'active',
        currentAnswer: null,
        lastResult: null,
      };
    case 'TICK':
      return { ...state, elapsedMs: action.elapsed };
    default:
      return state;
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export interface ExerciseRunnerProps<TConfig = unknown, TAnswer = unknown> {
  definition: ExerciseDefinition<TConfig>;
  sessionId?: string;
  analytics?: AnalyticsTracker;
  onComplete?: (result: ExerciseResult, breakdown: ScoreBreakdown) => void;
  autoStart?: boolean;
}

export function ExerciseRunner<TConfig = unknown, TAnswer = unknown>({
  definition,
  sessionId = crypto.randomUUID(),
  analytics,
  onComplete,
  autoStart = true,
}: ExerciseRunnerProps<TConfig, TAnswer>) {
  const plugin = resolvePlugin<TConfig, TAnswer>(definition.type);
  const [state, dispatch] = useReducer(
    reducer<TAnswer>,
    makeInitialState<TAnswer>(sessionId),
  );
  const [scoreBreakdown, setScoreBreakdown] = React.useState<ScoreBreakdown | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Timer ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (state.exerciseState === 'active') {
      startTimeRef.current = Date.now() - state.elapsedMs;
      timerRef.current = setInterval(() => {
        dispatch({ type: 'TICK', elapsed: Date.now() - startTimeRef.current });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.exerciseState]);

  // ── Auto-start ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (autoStart && state.exerciseState === 'idle') {
      dispatch({ type: 'START' });
      analytics?.trackStart(definition.id, definition.type, sessionId);
    }
  }, [autoStart]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleAnswerChange = useCallback((answer: TAnswer) => {
    dispatch({ type: 'SET_ANSWER', answer });
  }, []);

  const handleSubmit = useCallback(() => {
    if (!state.currentAnswer || state.exerciseState !== 'active') return;

    const graderOutput = plugin.grader(definition.config, state.currentAnswer);
    const breakdown = gradeAttempt(
      graderOutput,
      state.hintsUsed,
      state.attemptsUsed,
      {
        maxScore: 100,
        passingThreshold: 0.7,
        penaltyPerHint: 0.05,
        penaltyPerAttempt: 0.1,
        strategy: 'partial',
      },
    );

    const attemptId = crypto.randomUUID();
    const result: ExerciseResult = {
      attemptId,
      exerciseId: definition.id,
      passed: breakdown.passed,
      rawScore: breakdown.rawScore,
      finalScore: breakdown.finalScore,
      maxScore: breakdown.maxScore,
      feedback: graderOutput.feedback,
      breakdown: graderOutput.breakdown,
    };

    setScoreBreakdown(breakdown);
    dispatch({ type: 'SUBMIT', result, breakdown });

    analytics?.trackAttempt(
      definition.id,
      definition.type,
      sessionId,
      state.attemptsUsed + 1,
      breakdown.finalScore / breakdown.maxScore,
      breakdown.passed,
      state.elapsedMs,
    );

    if (breakdown.passed) {
      analytics?.trackComplete(
        definition.id,
        definition.type,
        sessionId,
        breakdown.finalScore / breakdown.maxScore,
        state.attemptsUsed + 1,
        state.hintsUsed,
        state.elapsedMs,
        true,
      );
      onComplete?.(result, breakdown);
    }
  }, [state, plugin, definition, sessionId, analytics, onComplete]);

  const handleRequestHint = useCallback(() => {
    const nextIndex = state.hintsRevealed.length;
    if (nextIndex >= definition.hints.length) return;

    let hint: HintContent | null = null;
    if (plugin.generateHint) {
      hint = plugin.generateHint(definition.config, nextIndex);
    }
    if (!hint) {
      hint = definition.hints[nextIndex] ?? null;
    }
    if (!hint) return;

    dispatch({ type: 'REQUEST_HINT', hint });
    analytics?.trackHint(definition.id, definition.type, sessionId, hint.level, nextIndex + 1);
  }, [state, definition, plugin, sessionId, analytics]);

  const handleReset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  return (
    <ExerciseRenderer
      plugin={plugin}
      definition={definition}
      state={state}
      scoreBreakdown={scoreBreakdown}
      onAnswerChange={handleAnswerChange}
      onSubmit={handleSubmit}
      onRequestHint={handleRequestHint}
      onReset={handleReset}
    />
  );
}
