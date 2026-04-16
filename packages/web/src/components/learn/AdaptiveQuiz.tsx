'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdaptiveStore, QuizCompleteResult, NextQuizItem } from '@/stores/adaptiveStore';
import { useLearnStore } from '@/stores/learnStore';

// ── Types ──────────────────────────────────────────────────────────────────

interface Question {
  id:             string;
  question_text:  string;
  question_type:  string;
  options:        string[];
  correct_answer: string;
  explanation:    string | null;
  difficulty:     number;
}

interface AdaptiveQuizProps {
  courseId:   string;
  onClose?:   () => void;
  onComplete?: (result: QuizCompleteResult) => void;
}

// ── Ability meter ──────────────────────────────────────────────────────────

function AbilityMeter({ theta, se }: { theta: number; se: number }) {
  // Map θ (-3, +3) to percentage (0, 100)
  const pct     = Math.round(((theta + 3) / 6) * 100);
  const ciLow   = Math.max(0, Math.round(((theta - 1.96 * se + 3) / 6) * 100));
  const ciHigh  = Math.min(100, Math.round(((theta + 1.96 * se + 3) / 6) * 100));

  const label =
    theta >= 2  ? 'Expert'
    : theta >= 1  ? 'Advanced'
    : theta >= 0  ? 'Intermediate'
    : theta >= -1 ? 'Developing'
    : 'Beginner';

  return (
    <div style={{ padding: '8px 14px', background: '#111827', borderRadius: 8, border: '1px solid #1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: '#6b7280' }}>Ability estimate</span>
        <span style={{ fontSize: 11, color: '#f59e0b', fontWeight: 700 }}>{label}</span>
      </div>
      {/* Track */}
      <div style={{ position: 'relative', height: 10, background: '#1f2937', borderRadius: 5, overflow: 'hidden' }}>
        {/* CI band */}
        <div style={{
          position: 'absolute', top: 0, bottom: 0,
          left: `${ciLow}%`, width: `${ciHigh - ciLow}%`,
          background: 'rgba(249,115,22,0.2)',
        }} />
        {/* Point estimate */}
        <motion.div
          style={{
            position: 'absolute', top: 1, bottom: 1, width: 8, borderRadius: 4,
            background: '#f59e0b', left: `${Math.max(0, pct - 1)}%`,
          }}
          animate={{ left: `${Math.max(0, pct - 1)}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontSize: 9, color: '#4b5563' }}>Beginner</span>
        <span style={{ fontSize: 9, color: '#6b7280' }}>SE ±{se.toFixed(2)}</span>
        <span style={{ fontSize: 9, color: '#4b5563' }}>Expert</span>
      </div>
    </div>
  );
}

// ── Difficulty pip ─────────────────────────────────────────────────────────

function DifficultyPips({ value }: { value: number }) {
  const levels = 5;
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {Array.from({ length: levels }).map((_, i) => (
        <div
          key={i}
          style={{
            width: 6, height: 6, borderRadius: '50%',
            background: i < value ? '#f59e0b' : '#374151',
          }}
        />
      ))}
    </div>
  );
}

// ── Results screen ─────────────────────────────────────────────────────────

function QuizResults({ result, onClose }: { result: QuizCompleteResult; onClose?: () => void }) {
  const correct = result.performance.filter((p) => p.correct).length;
  const total   = result.performance.length;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{ textAlign: 'center', padding: 32 }}
    >
      <div style={{ fontSize: 48, marginBottom: 8 }}>
        {result.ability >= 1 ? '🏆' : result.ability >= 0 ? '🎯' : '📚'}
      </div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f9fafb', marginBottom: 4 }}>
        Quiz Complete
      </h2>
      <p style={{ color: '#9ca3af', marginBottom: 24, fontSize: 14 }}>
        Analysed {total} questions to estimate your ability
      </p>

      {/* Stats grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24,
      }}>
        {[
          { label: 'Ability Level', value: describeAbility(result.ability), color: '#f59e0b' },
          { label: 'Percentile', value: `~${result.percentileEstimate}th`, color: '#22c55e' },
          { label: 'Accuracy', value: `${total > 0 ? Math.round((correct / total) * 100) : 0}%`, color: '#3b82f6' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#111827', borderRadius: 8, padding: '12px 8px', border: '1px solid #1f2937' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Ability range */}
      <div style={{ background: '#111827', borderRadius: 8, padding: 12, marginBottom: 24, border: '1px solid #1f2937', textAlign: 'left' }}>
        <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 4 }}>95% Confidence Interval</div>
        <div style={{ fontSize: 13, color: '#e5e7eb' }}>
          θ = <strong style={{ color: '#f59e0b' }}>{result.ability.toFixed(2)}</strong>
          &nbsp;[{result.ciLower.toFixed(2)}, {result.ciUpper.toFixed(2)}]
        </div>
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
          Stopped: {result.terminationReason.replace(/_/g, ' ')} • {total} items
        </div>
      </div>

      <button
        onClick={onClose}
        style={{
          padding: '10px 28px',
          background: '#3b82f6',
          color: '#fff',
          border: 'none',
          borderRadius: 8,
          fontWeight: 600,
          cursor: 'pointer',
          fontSize: 14,
        }}
      >
        Done
      </button>
    </motion.div>
  );
}

function describeAbility(theta: number): string {
  if (theta >= 2)  return 'Expert';
  if (theta >= 1)  return 'Advanced';
  if (theta >= 0)  return 'Intermediate';
  if (theta >= -1) return 'Developing';
  return 'Beginner';
}

// ── Main component ─────────────────────────────────────────────────────────

export default function AdaptiveQuiz({ courseId, onClose, onComplete }: AdaptiveQuizProps) {
  const {
    quizSession, currentQuizItem, quizResult,
    startAdaptiveQuiz, submitQuizAnswer, abandonQuiz, loadingQuiz,
  } = useAdaptiveStore();

  const [question, setQuestion]       = useState<Question | null>(null);
  const [selected, setSelected]       = useState<string | null>(null);
  const [revealed, setRevealed]       = useState(false);
  const [fetchingQ, setFetchingQ]     = useState(false);

  // Fetch question details when item changes
  useEffect(() => {
    if (!currentQuizItem?.questionId) return;
    setFetchingQ(true);
    setSelected(null);
    setRevealed(false);

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/adaptive/question/${currentQuizItem.questionId}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => data && setQuestion(data))
      .catch(() => {})
      .finally(() => setFetchingQ(false));
  }, [currentQuizItem?.questionId]);

  // Handle quiz result
  useEffect(() => {
    if (quizResult) onComplete?.(quizResult);
  }, [quizResult, onComplete]);

  const handleStart = () => startAdaptiveQuiz(courseId);

  const handleOptionSelect = (option: string) => {
    if (revealed) return;
    setSelected(option);
  };

  const handleReveal = async () => {
    if (!selected || !question || !currentQuizItem) return;
    setRevealed(true);
    const correct = selected === question.correct_answer;
    await submitQuizAnswer(currentQuizItem.questionId, correct);
  };

  // ── Not started ────────────────────────────────────────────────────────
  if (!quizSession && !quizResult) {
    return (
      <div style={{ padding: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🎯</div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#f9fafb', marginBottom: 8 }}>
          Adaptive Quiz
        </h2>
        <p style={{ color: '#9ca3af', fontSize: 13, marginBottom: 24, maxWidth: 360, margin: '0 auto 24px' }}>
          Computerised Adaptive Testing: questions adjust to your level in real-time.
          Stops automatically when your ability estimate is precise enough.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button
            onClick={handleStart}
            disabled={loadingQuiz}
            style={{
              padding: '10px 28px', background: '#3b82f6', color: '#fff',
              border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: 14,
            }}
          >
            {loadingQuiz ? 'Starting…' : 'Start Adaptive Quiz'}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              style={{
                padding: '10px 20px', background: 'transparent', color: '#9ca3af',
                border: '1px solid #374151', borderRadius: 8, cursor: 'pointer', fontSize: 14,
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Results ────────────────────────────────────────────────────────────
  if (quizResult) {
    return <QuizResults result={quizResult} onClose={onClose} />;
  }

  // ── Question ───────────────────────────────────────────────────────────
  const item = currentQuizItem as NextQuizItem;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            background: '#1d4ed8',
            color: '#93c5fd',
            borderRadius: 20,
            padding: '3px 10px',
            fontSize: 11,
            fontWeight: 700,
          }}>
            Q{item.itemNumber} of up to 30
          </span>
          <DifficultyPips value={Math.round((item.expectedP - 0.25) / 0.75 * 5)} />
        </div>
        <button
          onClick={abandonQuiz}
          style={{
            background: 'transparent', border: 'none', color: '#6b7280',
            cursor: 'pointer', fontSize: 13, padding: '4px 8px',
          }}
        >
          ✕ End quiz
        </button>
      </div>

      {/* Ability meter */}
      <AbilityMeter theta={item.thetaEstimate} se={item.thetaSE} />

      {/* Question card */}
      <AnimatePresence mode="wait">
        {fetchingQ || !question ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ padding: 32, textAlign: 'center', color: '#6b7280', background: '#111827', borderRadius: 10 }}
          >
            Loading question…
          </motion.div>
        ) : (
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            style={{
              background: '#111827', borderRadius: 10, padding: '20px 22px',
              border: '1px solid #1f2937',
            }}
          >
            <p style={{ fontSize: 15, color: '#f3f4f6', marginBottom: 18, lineHeight: 1.5 }}>
              {question.question_text}
            </p>

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {question.options.map((opt: string) => {
                const isSelected = selected === opt;
                const isCorrect  = opt === question.correct_answer;
                const showResult = revealed;

                let bg     = '#1f2937';
                let border = '#374151';
                let color  = '#e5e7eb';

                if (showResult) {
                  if (isCorrect)                     { bg = '#052e16'; border = '#16a34a'; color = '#86efac'; }
                  else if (isSelected && !isCorrect) { bg = '#2d1b1b'; border = '#dc2626'; color = '#fca5a5'; }
                } else if (isSelected) {
                  bg = '#1e3a5f'; border = '#3b82f6'; color = '#93c5fd';
                }

                return (
                  <button
                    key={opt}
                    onClick={() => handleOptionSelect(opt)}
                    disabled={revealed}
                    style={{
                      background: bg, border: `1.5px solid ${border}`, borderRadius: 8,
                      padding: '10px 14px', textAlign: 'left', color, cursor: revealed ? 'default' : 'pointer',
                      fontSize: 13, transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 8,
                    }}
                  >
                    {showResult && isCorrect && <span>✓</span>}
                    {showResult && isSelected && !isCorrect && <span>✗</span>}
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Explanation */}
            <AnimatePresence>
              {revealed && question.explanation && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  style={{
                    marginTop: 14, padding: '10px 14px', background: '#0c1a30',
                    borderRadius: 8, border: '1px solid #1d4ed8', fontSize: 12, color: '#93c5fd',
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Explanation:</strong> {question.explanation}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action button */}
      {!fetchingQ && question && (
        <button
          onClick={handleReveal}
          disabled={!selected || revealed}
          style={{
            padding: '11px 24px',
            background: selected && !revealed ? '#3b82f6' : '#1f2937',
            color: selected && !revealed ? '#fff' : '#4b5563',
            border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 14,
            cursor: selected && !revealed ? 'pointer' : 'default',
            transition: 'all 0.15s',
          }}
        >
          {revealed ? 'Loading next…' : selected ? 'Submit Answer' : 'Select an answer'}
        </button>
      )}
    </div>
  );
}
