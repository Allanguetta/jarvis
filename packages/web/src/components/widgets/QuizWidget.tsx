'use client';

import React, { useState, useCallback, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Types ──────────────────────────────────────────────────────────────────────

type QuestionType = 'multiple_choice' | 'matching' | 'fill_blank' | 'ordering';

interface Question {
  type: QuestionType;
  question: string;
  options?: string[];
  pairs?: Array<{ left: string; right: string }>;
  answer?: string | string[];
  explanation?: string;
}

export interface QuizWidgetProps {
  title?: string;
  questions?: Question[];
}

// ── Default quiz ───────────────────────────────────────────────────────────────

const DEFAULT_QUESTIONS: Question[] = [
  {
    type: 'multiple_choice',
    question: 'Which algorithm has O(n log n) average-case time complexity?',
    options: ['Bubble Sort', 'Selection Sort', 'Merge Sort', 'Insertion Sort'],
    answer: 'Merge Sort',
    explanation: 'Merge Sort divides the array into halves recursively (log n levels) and merges in O(n) per level, giving O(n log n) overall.',
  },
  {
    type: 'matching',
    question: 'Match each activation function to its output range.',
    pairs: [
      { left: 'Sigmoid', right: '(0, 1)' },
      { left: 'Tanh', right: '(−1, 1)' },
      { left: 'ReLU', right: '[0, ∞)' },
      { left: 'Linear', right: '(−∞, ∞)' },
    ],
    explanation: 'Sigmoid squashes to (0,1), Tanh to (−1,1), ReLU clips negatives, Linear passes through unchanged.',
  },
  {
    type: 'fill_blank',
    question: 'In gradient descent, the update rule is θ := θ − α · ___.',
    answer: '∇J(θ)',
    explanation: 'We subtract the gradient ∇J(θ) scaled by the learning rate α to move the parameter in the direction of steepest descent.',
  },
  {
    type: 'ordering',
    question: 'Order the steps of training a supervised ML model:',
    options: [
      'Compute loss on predictions',
      'Collect labelled training data',
      'Choose a model architecture',
      'Update parameters via backpropagation',
      'Make predictions (forward pass)',
    ],
    answer: [
      'Collect labelled training data',
      'Choose a model architecture',
      'Make predictions (forward pass)',
      'Compute loss on predictions',
      'Update parameters via backpropagation',
    ],
    explanation: 'Data → Architecture → Forward pass → Loss → Backprop. This loop repeats each epoch.',
  },
];

// ── Multiple Choice ────────────────────────────────────────────────────────────

function MultipleChoiceQ({ question, onAnswer, submitted, correct }: {
  question: Question; onAnswer: (ans: string) => void; submitted: boolean; correct: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const pick = (opt: string) => {
    if (submitted) return;
    setSelected(opt);
    onAnswer(opt);
  };

  return (
    <div className="space-y-2">
      {question.options?.map((opt, i) => {
        const isSelected = selected === opt;
        const isCorrect = opt === question.answer;
        const showResult = submitted && (isSelected || isCorrect);
        return (
          <motion.button key={i} onClick={() => pick(opt)} disabled={submitted}
            whileHover={!submitted ? { x: 2 } : {}}
            className={`w-full text-left px-4 py-3 rounded-xl border text-[13px] transition-all ${
              showResult && isCorrect ? 'bg-sf-success/10 border-sf-success/40 text-sf-success'
              : showResult && isSelected && !isCorrect ? 'bg-sf-coral/10 border-sf-coral/40 text-sf-coral'
              : isSelected && !submitted ? 'bg-sf-accent/10 border-sf-accent/40 text-sf-accent'
              : 'border-sf-border text-sf-secondary hover:border-sf-accent/30 hover:text-sf-text'
            }`}>
            <span className="flex items-center gap-3">
              <span className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center text-[10px] font-bold ${
                showResult && isCorrect ? 'border-sf-success bg-sf-success text-white'
                : showResult && isSelected ? 'border-sf-coral bg-sf-coral text-white'
                : isSelected ? 'border-sf-accent' : 'border-sf-border'
              }`}>
                {showResult && isCorrect ? '✓' : showResult && isSelected ? '✗' : String.fromCharCode(65 + i)}
              </span>
              {opt}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

// ── Matching ───────────────────────────────────────────────────────────────────

function MatchingQ({ question, onAnswer, submitted }: {
  question: Question; onAnswer: (ans: string) => void; submitted: boolean;
}) {
  const pairs = question.pairs ?? [];
  const rights = [...pairs.map(p => p.right)].sort(() => Math.random() - 0.5);
  const [shuffled] = useState(rights);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [dragging, setDragging] = useState<string | null>(null);

  const drop = (left: string, right: string) => {
    if (submitted) return;
    const newMatches = { ...matches, [left]: right };
    setMatches(newMatches);
    if (Object.keys(newMatches).length === pairs.length) {
      const correct = pairs.every(p => newMatches[p.left] === p.right);
      onAnswer(correct ? 'correct' : 'incorrect');
    }
  };

  const unmatched = shuffled.filter(r => !Object.values(matches).includes(r));

  return (
    <div className="flex gap-6">
      {/* Left column */}
      <div className="flex-1 space-y-2">
        {pairs.map(({ left }) => (
          <div key={left}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); if (dragging) drop(left, dragging); }}
            className={`relative flex items-center justify-between px-3 py-2.5 rounded-lg border text-[12px] min-h-[44px] ${
              matches[left] ? 'border-sf-success/30 bg-sf-success/5' : 'border-sf-border border-dashed bg-sf-elevated'
            }`}>
            <span className="text-sf-text font-medium">{left}</span>
            {matches[left] && (
              <span className="ml-2 text-sf-success text-xs bg-sf-success/10 px-2 py-0.5 rounded">{matches[left]}</span>
            )}
            {!matches[left] && <span className="text-sf-muted text-xs">drop here</span>}
          </div>
        ))}
      </div>

      {/* Right column (draggable) */}
      <div className="flex-1 space-y-2">
        {submitted
          ? pairs.map(({ right }) => (
              <div key={right} className="px-3 py-2.5 rounded-lg border border-sf-success/30 bg-sf-success/5 text-sf-success text-[12px] min-h-[44px] flex items-center">{right}</div>
            ))
          : unmatched.map(right => (
              <div key={right} draggable onDragStart={() => setDragging(right)} onDragEnd={() => setDragging(null)}
                className="px-3 py-2.5 rounded-lg border border-sf-border bg-sf-surface text-sf-text text-[12px] min-h-[44px] flex items-center cursor-grab active:cursor-grabbing hover:border-sf-accent/40 hover:bg-sf-elevated transition-colors">
                {right}
              </div>
            ))
        }
      </div>
    </div>
  );
}

// ── Fill in Blank ──────────────────────────────────────────────────────────────

function FillBlankQ({ question, onAnswer, submitted, correct }: {
  question: Question; onAnswer: (ans: string) => void; submitted: boolean; correct: boolean;
}) {
  const [val, setVal] = useState('');

  return (
    <div>
      <div className={`flex items-center gap-2 mt-3 p-3 rounded-xl border ${submitted ? (correct ? 'border-sf-success/30 bg-sf-success/5' : 'border-sf-coral/30 bg-sf-coral/5') : 'border-sf-border bg-sf-elevated'}`}>
        <input
          value={val}
          onChange={e => { setVal(e.target.value); onAnswer(e.target.value); }}
          disabled={submitted}
          placeholder="Type your answer…"
          className="flex-1 bg-transparent text-sf-text text-[13px] font-mono focus:outline-none placeholder:text-sf-muted"
        />
        {submitted && (
          <span className={`text-xs font-mono ${correct ? 'text-sf-success' : 'text-sf-coral'}`}>
            {correct ? '✓ Correct' : `✗ ${question.answer}`}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Ordering ───────────────────────────────────────────────────────────────────

function OrderingQ({ question, onAnswer, submitted }: {
  question: Question; onAnswer: (ans: string[]) => void; submitted: boolean;
}) {
  const [items, setItems] = useState(() => [...(question.options ?? [])].sort(() => Math.random() - 0.5));
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const swap = (a: number, b: number) => {
    const next = [...items];
    const tmp = next[a]!; next[a] = next[b]!; next[b] = tmp;
    setItems(next);
    onAnswer(next);
  };

  const correct = Array.isArray(question.answer) ? question.answer : [];

  return (
    <div className="space-y-1.5">
      {items.map((item, i) => {
        const isCorrect = submitted && correct[i] === item;
        const isWrong = submitted && correct[i] !== item;
        return (
          <div key={item}
            draggable={!submitted}
            onDragStart={() => setDraggingIdx(i)}
            onDragOver={e => e.preventDefault()}
            onDrop={() => { if (draggingIdx !== null && draggingIdx !== i) swap(draggingIdx, i); }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border text-[12px] transition-all ${
              isCorrect ? 'border-sf-success/30 bg-sf-success/5 text-sf-success'
              : isWrong ? 'border-sf-coral/30 bg-sf-coral/5 text-sf-coral'
              : 'border-sf-border bg-sf-elevated text-sf-text cursor-grab active:cursor-grabbing hover:border-sf-accent/30'
            }`}>
            <span className="w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center bg-sf-surface border border-sf-border text-sf-muted flex-shrink-0">{i + 1}</span>
            <span className="flex-1">{item}</span>
            {!submitted && <span className="text-sf-muted text-xs select-none">⋮⋮</span>}
            {isCorrect && <span className="text-sf-success text-xs">✓</span>}
          </div>
        );
      })}
      {submitted && (
        <div className="pt-1">
          <p className="text-[11px] text-sf-muted">Correct order:</p>
          {correct.map((c, i) => (
            <p key={i} className="text-[11px] text-sf-secondary font-mono">{i + 1}. {c}</p>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main QuizWidget ────────────────────────────────────────────────────────────

const TYPE_ICONS: Record<QuestionType, string> = {
  multiple_choice: '◉', matching: '⇄', fill_blank: '▭', ordering: '≡',
};
const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'Multiple Choice', matching: 'Drag & Match', fill_blank: 'Fill in the Blank', ordering: 'Put in Order',
};

export default function QuizWidget({ title = 'Knowledge Check', questions = DEFAULT_QUESTIONS }: QuizWidgetProps) {
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(string | string[] | null)[]>(Array(questions.length).fill(null));
  const [submitted, setSubmitted] = useState<boolean[]>(Array(questions.length).fill(false));
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const question = questions[currentQ]!;
  const isSubmitted = submitted[currentQ]!;
  const currentAnswer = answers[currentQ];

  const checkCorrect = (q: Question, ans: string | string[] | null): boolean => {
    if (!ans) return false;
    if (q.type === 'multiple_choice') return String(ans) === String(q.answer);
    if (q.type === 'fill_blank') {
      const expected = String(q.answer).toLowerCase().trim();
      return String(ans).toLowerCase().trim() === expected || String(ans).toLowerCase().includes(expected.split(' ')[0]!.toLowerCase());
    }
    if (q.type === 'matching') return String(ans) === 'correct';
    if (q.type === 'ordering') {
      const expected = q.answer as string[];
      const got = ans as string[];
      return expected.every((e, i) => e === got[i]);
    }
    return false;
  };

  const handleSubmit = () => {
    if (!answers[currentQ]) return;
    const newSubmitted = [...submitted];
    newSubmitted[currentQ] = true;
    setSubmitted(newSubmitted);
    if (checkCorrect(question, answers[currentQ]!)) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) setCurrentQ(q => q + 1);
    else setDone(true);
  };

  const reset = () => {
    setCurrentQ(0);
    setAnswers(Array(questions.length).fill(null));
    setSubmitted(Array(questions.length).fill(false));
    setScore(0);
    setDone(false);
  };

  const percentage = Math.round((score / questions.length) * 100);

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-sf-accent">Quiz</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Progress dots */}
          <div className="flex gap-1">
            {questions.map((_, i) => (
              <button key={i} onClick={() => { if (submitted[i] || i === 0 || submitted[i - 1]) setCurrentQ(i); }}
                className={`w-2 h-2 rounded-full transition-all ${
                  submitted[i] ? (checkCorrect(questions[i]!, answers[i]!) ? 'bg-sf-success' : 'bg-sf-coral')
                  : i === currentQ ? 'bg-sf-accent scale-125' : 'bg-sf-border'
                }`} />
            ))}
          </div>
          <span className="sf-label">{currentQ + 1}/{questions.length}</span>
        </div>
      </div>

      <div className="p-5">
        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div key={currentQ} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.15 }} className="space-y-4">
              {/* Question type badge */}
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-sf-accent/10 text-sf-accent border border-sf-accent/20">
                  {TYPE_ICONS[question.type]} {TYPE_LABELS[question.type]}
                </span>
              </div>

              {/* Question text */}
              <p className="text-[14px] text-sf-text font-medium leading-relaxed">{question.question}</p>

              {/* Question component */}
              {question.type === 'multiple_choice' && (
                <MultipleChoiceQ question={question} onAnswer={ans => { const a = [...answers]; a[currentQ] = ans; setAnswers(a); }}
                  submitted={isSubmitted} correct={checkCorrect(question, answers[currentQ]!)} />
              )}
              {question.type === 'matching' && (
                <MatchingQ question={question} onAnswer={ans => { const a = [...answers]; a[currentQ] = ans; setAnswers(a); }}
                  submitted={isSubmitted} />
              )}
              {question.type === 'fill_blank' && (
                <FillBlankQ question={question} onAnswer={ans => { const a = [...answers]; a[currentQ] = ans; setAnswers(a); }}
                  submitted={isSubmitted} correct={checkCorrect(question, answers[currentQ]!)} />
              )}
              {question.type === 'ordering' && (
                <OrderingQ question={question} onAnswer={ans => { const a = [...answers]; a[currentQ] = ans; setAnswers(a); }}
                  submitted={isSubmitted} />
              )}

              {/* Explanation */}
              <AnimatePresence>
                {isSubmitted && question.explanation && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
                    <div className={`rounded-xl border p-3 ${checkCorrect(question, answers[currentQ]!) ? 'border-sf-success/30 bg-sf-success/5' : 'border-sf-coral/30 bg-sf-coral/5'}`}>
                      <p className="text-[12px] font-medium mb-1">{checkCorrect(question, answers[currentQ]!) ? '✓ Correct!' : '✗ Not quite'}</p>
                      <p className="text-[12px] text-sf-secondary leading-relaxed">{question.explanation}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                {!isSubmitted ? (
                  <button onClick={handleSubmit} disabled={!answers[currentQ]}
                    className="flex-1 h-9 rounded-lg bg-sf-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40">
                    Submit Answer
                  </button>
                ) : (
                  <button onClick={handleNext}
                    className="flex-1 h-9 rounded-lg bg-sf-elevated border border-sf-border text-sf-text text-sm font-medium hover:bg-sf-surface transition-colors">
                    {currentQ < questions.length - 1 ? 'Next Question →' : 'See Results →'}
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div key="results" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4 space-y-4">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto text-2xl font-bold border-4 border-sf-accent/30"
                style={{ background: `conic-gradient(var(--color-sf-accent) ${percentage}%, var(--color-sf-elevated) 0)` }}>
                <span className="bg-sf-card rounded-full w-14 h-14 flex items-center justify-center text-sf-text text-xl font-bold">{percentage}%</span>
              </div>
              <div>
                <p className="text-lg font-semibold text-sf-text">{score}/{questions.length} Correct</p>
                <p className="text-[13px] text-sf-secondary mt-1">
                  {percentage >= 80 ? 'Excellent work! 🎉' : percentage >= 60 ? 'Good effort! Keep practising.' : 'Keep studying — you\'ll get there!'}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {questions.map((q, i) => (
                  <div key={i} className={`rounded-lg p-2 text-center ${checkCorrect(q, answers[i]!) ? 'bg-sf-success/10 border border-sf-success/20' : 'bg-sf-coral/10 border border-sf-coral/20'}`}>
                    <p className="text-[10px] text-sf-muted mb-0.5">Q{i + 1}</p>
                    <p className={`text-lg ${checkCorrect(q, answers[i]!) ? 'text-sf-success' : 'text-sf-coral'}`}>{checkCorrect(q, answers[i]!) ? '✓' : '✗'}</p>
                  </div>
                ))}
              </div>
              <button onClick={reset} className="h-9 px-6 rounded-lg border border-sf-border text-sf-text text-sm hover:bg-sf-elevated transition-colors">
                Retake Quiz
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
