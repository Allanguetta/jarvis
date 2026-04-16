'use client';

import { useState, useEffect, useCallback } from 'react';

interface BreakOverlayProps {
  breakDurationMinutes: number;
  sessionMinutes: number;
  onResume: () => void;
  onBreakTaken: () => void;
}

export default function BreakOverlay({ breakDurationMinutes, sessionMinutes, onResume, onBreakTaken }: BreakOverlayProps) {
  const totalSeconds = breakDurationMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [breathPhase, setBreathPhase] = useState<'in' | 'hold' | 'out'>('in');
  const canResume = secondsLeft <= 0;

  // Countdown timer
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  // Breathing cycle: 4s in, 4s hold, 4s out
  useEffect(() => {
    const cycle = () => {
      setBreathPhase('in');
      setTimeout(() => setBreathPhase('hold'), 4000);
      setTimeout(() => setBreathPhase('out'), 8000);
    };
    cycle();
    const interval = setInterval(cycle, 12000);
    return () => clearInterval(interval);
  }, []);

  const handleResume = useCallback(() => {
    onBreakTaken();
    onResume();
  }, [onBreakTaken, onResume]);

  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const breathText = breathPhase === 'in' ? 'Breathe in...' : breathPhase === 'hold' ? 'Hold...' : 'Breathe out...';
  const breathScale = breathPhase === 'in' ? 'scale-125' : breathPhase === 'hold' ? 'scale-125' : 'scale-100';

  return (
    <div className="fixed inset-0 z-[100] bg-sf-bg flex items-center justify-center">
      <div className="text-center max-w-md px-6">
        {/* Breathing circle */}
        <div className="relative w-40 h-40 mx-auto mb-8">
          <div className={`absolute inset-0 rounded-full bg-teal-500/10 border border-teal-500/20 transition-transform duration-[4000ms] ease-in-out ${breathScale}`} />
          <div className={`absolute inset-4 rounded-full bg-teal-500/5 border border-teal-500/10 transition-transform duration-[4000ms] ease-in-out ${breathScale}`} />
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[14px] text-teal-500/80 font-medium">{breathText}</p>
          </div>
        </div>

        {/* Message */}
        <h2 className="text-2xl font-bold text-sf-text mb-2">Time for a Break</h2>
        <p className="text-[14px] text-sf-secondary leading-relaxed mb-2">
          You've been studying for <span className="text-teal-500 font-semibold">{sessionMinutes} minutes</span>.
          Your brain needs a moment to consolidate what you've learned.
        </p>
        <p className="text-[12px] text-sf-muted/50 mb-8">
          Stand up, stretch, look at something far away, or grab some water.
        </p>

        {/* Timer */}
        <div className="mb-8">
          {!canResume ? (
            <>
              <p className="text-4xl font-mono font-bold text-sf-text mb-1">
                {minutes}:{secs.toString().padStart(2, '0')}
              </p>
              <p className="text-[11px] text-sf-muted">until you can resume</p>
              {/* Progress bar */}
              <div className="mt-4 mx-auto max-w-[200px] h-1.5 bg-sf-elevated rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-500 rounded-full transition-all duration-1000"
                  style={{ width: `${((totalSeconds - secondsLeft) / totalSeconds) * 100}%` }}
                />
              </div>
            </>
          ) : (
            <div className="animate-fade-in">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-500">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <p className="text-[14px] text-emerald-500 font-semibold">Break complete! Ready to continue?</p>
            </div>
          )}
        </div>

        {/* Resume button */}
        <button
          onClick={handleResume}
          disabled={!canResume}
          className={`px-8 py-3 rounded-xl text-[14px] font-semibold transition-all ${
            canResume
              ? 'bg-teal-600 text-white hover:bg-teal-500 shadow-lg shadow-teal-900/30'
              : 'bg-sf-elevated text-sf-muted/30 cursor-not-allowed'
          }`}
        >
          {canResume ? 'Resume Studying' : 'Take a break first...'}
        </button>

        {/* Skip option (subtle) */}
        {!canResume && (
          <button
            onClick={handleResume}
            className="block mx-auto mt-4 text-[11px] text-sf-muted/25 hover:text-sf-muted/50 transition-colors"
          >
            Skip break (not recommended)
          </button>
        )}
      </div>
    </div>
  );
}
