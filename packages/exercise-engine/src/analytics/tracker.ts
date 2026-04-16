import type {
  AnalyticsEvent,
  AnalyticsEventType,
  ExerciseMetrics,
} from '../types/analytics.js';

export interface AnalyticsAdapter {
  track(event: AnalyticsEvent): void | Promise<void>;
}

export class NoopAdapter implements AnalyticsAdapter {
  track(_event: AnalyticsEvent): void {}
}

/**
 * AnalyticsTracker — writes events to an in-memory store and optionally
 * forwards them to an injected adapter (e.g. PostHog, custom backend).
 */
export class AnalyticsTracker {
  private events: AnalyticsEvent[] = [];
  private adapter: AnalyticsAdapter;

  constructor(adapter: AnalyticsAdapter = new NoopAdapter()) {
    this.adapter = adapter;
  }

  private emit(event: AnalyticsEvent) {
    this.events.push(event);
    void this.adapter.track(event);
  }

  trackStart(exerciseId: string, exerciseType: string, sessionId: string) {
    this.emit({
      type: 'exercise_started',
      sessionId,
      exerciseId,
      exerciseType,
      occurredAt: Date.now(),
    });
  }

  trackAttempt(
    exerciseId: string,
    exerciseType: string,
    sessionId: string,
    attemptNumber: number,
    score: number,
    passed: boolean,
    timeTakenMs: number,
  ) {
    this.emit({
      type: 'attempt_submitted',
      sessionId,
      exerciseId,
      exerciseType,
      occurredAt: Date.now(),
      attemptNumber,
      score,
      passed,
      timeTakenMs,
    });
  }

  trackHint(
    exerciseId: string,
    exerciseType: string,
    sessionId: string,
    hintLevel: number,
    hintsUsedTotal: number,
  ) {
    this.emit({
      type: 'hint_requested',
      sessionId,
      exerciseId,
      exerciseType,
      occurredAt: Date.now(),
      hintLevel,
      hintsUsedTotal,
    });
  }

  trackComplete(
    exerciseId: string,
    exerciseType: string,
    sessionId: string,
    finalScore: number,
    totalAttempts: number,
    totalHintsUsed: number,
    totalTimeMs: number,
    passed: boolean,
  ) {
    this.emit({
      type: 'exercise_completed',
      sessionId,
      exerciseId,
      exerciseType,
      occurredAt: Date.now(),
      finalScore,
      totalAttempts,
      totalHintsUsed,
      totalTimeMs,
      passed,
    });
  }

  trackSessionEnd(sessionId: string, exercisesCompleted: number, aggregateScore: number) {
    this.emit({
      type: 'session_ended',
      sessionId,
      occurredAt: Date.now(),
      exercisesCompleted,
      aggregateScore,
    });
  }

  /** Returns all events for a session */
  getSessionEvents(sessionId: string): AnalyticsEvent[] {
    return this.events.filter(
      (e) => 'sessionId' in e && e.sessionId === sessionId,
    );
  }

  /** Aggregates metrics per exercise for adaptive difficulty */
  getMetrics(): ExerciseMetrics[] {
    const byExercise = new Map<string, {
      type: string;
      attempts: number;
      passes: number;
      scores: number[];
      times: number[];
      hints: number[];
      wrongAnswers: string[];
    }>();

    for (const event of this.events) {
      if (event.type === 'attempt_submitted') {
        const existing = byExercise.get(event.exerciseId) ?? {
          type: event.exerciseType,
          attempts: 0,
          passes: 0,
          scores: [],
          times: [],
          hints: [],
          wrongAnswers: [],
        };
        existing.attempts++;
        if (event.passed) existing.passes++;
        existing.scores.push(event.score);
        existing.times.push(event.timeTakenMs);
        byExercise.set(event.exerciseId, existing);
      }
    }

    return Array.from(byExercise.entries()).map(([exerciseId, data]) => ({
      exerciseId,
      exerciseType: data.type,
      totalAttempts: data.attempts,
      passRate: data.attempts > 0 ? data.passes / data.attempts : 0,
      avgScore: data.scores.length > 0
        ? data.scores.reduce((a, b) => a + b, 0) / data.scores.length
        : 0,
      avgTimeMs: data.times.length > 0
        ? data.times.reduce((a, b) => a + b, 0) / data.times.length
        : 0,
      avgHintsUsed: data.hints.length > 0
        ? data.hints.reduce((a, b) => a + b, 0) / data.hints.length
        : 0,
      commonWrongAnswers: [],
    }));
  }

  /** Export all events as JSON for the adaptive difficulty system */
  exportJSON(): string {
    return JSON.stringify(this.events, null, 2);
  }

  clear() {
    this.events = [];
  }
}
