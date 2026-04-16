'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthInit } from '@/hooks/useAuthInit';
import { useLearnStore, type Topic, type Concept, type Question } from '@/stores/learnStore';
import { api } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ContentBlockRenderer from '@/components/learn/ContentBlockRenderer';
import NotePopup from '@/components/notes/NotePopup';
import NoteViewer from '@/components/notes/NoteViewer';
import NotesLibrary from '@/components/notes/NotesLibrary';
import type { MagicNote } from '@jarvis/shared';
import LessonChat from '@/components/learn/LessonChat';
import TeachBack from '@/components/learn/TeachBack';
import ConnectionBridge from '@/components/learn/ConnectionBridge';
import RecallPracticeView from '@/components/learn/RecallPracticeView';
import BreakOverlay from '@/components/learn/BreakOverlay';
import DailyDoneScreen from '@/components/learn/DailyDoneScreen';
import { useAttentionStore } from '@/stores/attentionStore';
import dynamic from 'next/dynamic';

const ExercisesView = dynamic(() => import('@/components/learn/ExercisesView'), {
  loading: () => (
    <div className="max-w-2xl mx-auto text-center py-16">
      <div className="w-10 h-10 border-2 border-sf-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-sm text-sf-muted">Loading exercises...</p>
    </div>
  ),
  ssr: false,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Markdown = ReactMarkdown as any;

const difficultyLabels = ['', 'Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert'];
const difficultyColors = ['', 'text-green-400', 'text-emerald-400', 'text-yellow-400', 'text-orange-400', 'text-red-400'];

type ViewMode = 'path' | 'lesson' | 'quiz' | 'exercises' | 'chat' | 'notes' | 'recall';

function TopicCard({ topic, index, onStartLesson, onStartQuiz, onStartExercises, onStartRecall, isLast }: {
  topic: Topic; index: number; isLast: boolean;
  onStartLesson: (topicId: string) => void;
  onStartQuiz: (topicId: string) => void;
  onStartExercises: (topicId: string) => void;
  onStartRecall: (topicId: string) => void;
}) {
  const isLocked = topic.status === 'locked';
  const isComplete = topic.status === 'completed';
  const isActive = topic.status === 'in_progress' || topic.status === 'available';
  const progress = topic.total_concepts > 0
    ? Math.round((topic.completed_concepts / topic.total_concepts) * 100)
    : 0;

  // Color palette for section boxes — uses opacity-based colors that work in all themes
  const colors = [
    { bg: 'bg-indigo-500/[0.06]', activeBg: 'bg-indigo-500/[0.12]', border: 'border-indigo-500/20', activeBorder: 'border-indigo-500/40', icon: 'bg-indigo-500', text: 'text-indigo-500', pill: 'bg-indigo-500', light: 'bg-indigo-500/10' },
    { bg: 'bg-teal-500/[0.06]', activeBg: 'bg-teal-500/[0.12]', border: 'border-teal-500/20', activeBorder: 'border-teal-500/40', icon: 'bg-teal-500', text: 'text-teal-500', pill: 'bg-teal-500', light: 'bg-teal-500/10' },
    { bg: 'bg-amber-500/[0.06]', activeBg: 'bg-amber-500/[0.12]', border: 'border-amber-500/20', activeBorder: 'border-amber-500/40', icon: 'bg-amber-500', text: 'text-amber-500', pill: 'bg-amber-500', light: 'bg-amber-500/10' },
    { bg: 'bg-rose-500/[0.06]', activeBg: 'bg-rose-500/[0.12]', border: 'border-rose-500/20', activeBorder: 'border-rose-500/40', icon: 'bg-rose-500', text: 'text-rose-500', pill: 'bg-rose-500', light: 'bg-rose-500/10' },
    { bg: 'bg-violet-500/[0.06]', activeBg: 'bg-violet-500/[0.12]', border: 'border-violet-500/20', activeBorder: 'border-violet-500/40', icon: 'bg-violet-500', text: 'text-violet-500', pill: 'bg-violet-500', light: 'bg-violet-500/10' },
    { bg: 'bg-sky-500/[0.06]', activeBg: 'bg-sky-500/[0.12]', border: 'border-sky-500/20', activeBorder: 'border-sky-500/40', icon: 'bg-sky-500', text: 'text-sky-500', pill: 'bg-sky-500', light: 'bg-sky-500/10' },
  ];
  const c = colors[index % colors.length];

  return (
    <div className="flex flex-col items-center w-full">
      {/* Connector */}
      {index > 0 && (
        <div className={`w-0.5 h-5 rounded-full ${isComplete ? 'bg-sf-success/40' : 'bg-sf-border'}`} />
      )}

      {/* Box */}
      <div
        role="button"
        tabIndex={isLocked ? -1 : 0}
        onClick={() => !isLocked && onStartLesson(topic.id)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !isLocked) onStartLesson(topic.id); }}
        className={`relative w-full rounded-2xl p-4 text-left transition-all duration-200 border-2 ${
          isLocked
            ? 'opacity-35 cursor-not-allowed bg-sf-elevated border-sf-border grayscale'
            : isComplete
            ? `${c.bg} ${c.border} hover:shadow-md cursor-pointer`
            : isActive
            ? `${c.activeBg} ${c.activeBorder} shadow-lg cursor-pointer`
            : `${c.bg} ${c.border} hover:shadow-md cursor-pointer`
        }`}
      >
        <div className="flex items-center gap-3">
          {/* Number / status circle */}
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 text-white text-sm font-bold ${
            isComplete ? 'bg-sf-success' : isLocked ? 'bg-sf-muted/40' : c.icon
          }`}>
            {isComplete ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6 9 17l-5-5" /></svg>
            ) : isLocked ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></svg>
            ) : (
              index + 1
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className={`text-[14px] font-semibold truncate ${isLocked ? 'text-sf-muted' : 'text-sf-text'}`}>{topic.title}</h3>
            <p className="text-[11px] text-sf-muted mt-0.5">
              {isComplete ? `${topic.total_concepts} lessons · Done` :
               isActive && topic.completed_concepts > 0 ? `${topic.completed_concepts} of ${topic.total_concepts} lessons` :
               `${topic.total_concepts} lessons`}
            </p>
          </div>

          {/* Action pill */}
          {!isLocked && (
            <div className={`text-[11px] font-bold px-3 py-1.5 rounded-xl text-white ${
              isComplete ? 'bg-sf-success' : c.pill
            }`}>
              {isComplete ? 'Review' : isActive && topic.completed_concepts > 0 ? 'Continue' : 'Start'}
            </div>
          )}
        </div>

        {/* Progress bar */}
        {isActive && topic.total_concepts > 0 && topic.completed_concepts > 0 && (
          <div className="mt-3 h-2 bg-sf-border rounded-full overflow-hidden">
            <div className={`h-full ${c.icon} rounded-full transition-all duration-500`} style={{ width: `${progress}%` }} />
          </div>
        )}

        {/* Practice + Recall buttons — show for topics with at least 1 completed lesson */}
        {!isLocked && topic.completed_concepts > 0 && (
          <div className="mt-2.5 flex gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={(e) => { e.stopPropagation(); onStartExercises(topic.id); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${c.text} bg-sf-elevated hover:bg-sf-border`}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>
              Practice
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onStartRecall(topic.id); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${c.text} bg-sf-elevated hover:bg-sf-border`}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2a7 7 0 017 7c0 3-2 5-4 6.5V17H9v-1.5C7 14 5 12 5 9a7 7 0 017-7z" /><path d="M9 21h6" /></svg>
              Recall
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const diagramNodeColors: Record<string, { bg: string; border: string; text: string }> = {
  concept: { bg: 'bg-purple-500/10', border: 'border-purple-500/25', text: 'text-purple-500' },
  example: { bg: 'bg-blue-500/10', border: 'border-blue-500/25', text: 'text-blue-500' },
  detail: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', text: 'text-emerald-500' },
  warning: { bg: 'bg-red-500/10', border: 'border-red-500/25', text: 'text-red-500' },
};

function DiagramView({ diagram }: { diagram: { nodes: any[]; edges: any[] } }) {
  return (
    <div className="bg-sf-elevated border border-sf-border rounded-2xl p-5 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-400">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <circle cx="15.5" cy="8.5" r="1.5" />
          <circle cx="12" cy="15.5" r="1.5" />
        </svg>
        <h3 className="text-xs font-semibold text-sf-muted uppercase tracking-wider">Visual Overview</h3>
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        {diagram.nodes.map((node: any) => {
          const colors = diagramNodeColors[node.type] || diagramNodeColors.concept;
          return (
            <div
              key={node.id}
              className={`${colors.bg} ${colors.border} border rounded-xl px-4 py-3 max-w-[200px] transition-all hover:scale-[1.02]`}
            >
              <p className={`text-xs font-semibold ${colors.text} mb-1`}>{node.label}</p>
              {node.description && (
                <p className="text-[11px] text-sf-muted leading-relaxed">{node.description}</p>
              )}
            </div>
          );
        })}
      </div>

      {diagram.edges.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center mt-3">
          {diagram.edges.map((edge: any, i: number) => {
            const src = diagram.nodes.find((n: any) => n.id === edge.source);
            const tgt = diagram.nodes.find((n: any) => n.id === edge.target);
            if (!src || !tgt) return null;
            return (
              <span key={i} className="text-[10px] text-sf-muted/50 bg-sf-elevated px-2 py-0.5 rounded-full">
                {src.label} <span className="text-purple-400/50">→</span> {edge.label} <span className="text-purple-400/50">→</span> {tgt.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Quiz question card with robust answer matching
function QuizCard({ q, index, onAnswer }: {
  q: any; index: number;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const options: string[] = q.options || [];

  // Robust correct index — handle every format Claude might return
  const correctIndex = (() => {
    // 1. Explicit numeric index
    if (typeof q.correct_index === 'number' && q.correct_index >= 0 && q.correct_index < options.length) return q.correct_index;
    // 2. String answer field (could be "correct_answer" or "answer")
    const answerStr = q.correct_answer || q.answer;
    if (typeof answerStr === 'string') {
      // Exact match
      const exact = options.findIndex((o: string) => o.trim().toLowerCase() === answerStr.trim().toLowerCase());
      if (exact >= 0) return exact;
      // Strip letter prefix match (A) Option -> Option)
      const stripped = options.findIndex((o: string) => o.replace(/^[A-D]\)\s*/, '').trim().toLowerCase() === answerStr.replace(/^[A-D]\)\s*/, '').trim().toLowerCase());
      if (stripped >= 0) return stripped;
      // Partial/contains match
      const partial = options.findIndex((o: string) => o.toLowerCase().includes(answerStr.toLowerCase()) || answerStr.toLowerCase().includes(o.toLowerCase()));
      if (partial >= 0) return partial;
    }
    // 3. Boolean (true/false questions)
    if (typeof q.correct === 'boolean') return q.correct ? 0 : 1;
    return 0;
  })();

  const handleSelect = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    onAnswer(i === correctIndex);
  };

  const answered = selected !== null;
  const isRight = answered && selected === correctIndex;

  return (
    <div className="animate-fade-in-up" style={{ animationDelay: `${index * 80}ms` }}>
      <p className="text-[15px] font-medium text-sf-text mb-4 leading-relaxed">{q.question}</p>
      <div className="space-y-2">
        {options.map((opt: string, i: number) => {
          const isSelected = selected === i;
          const isCorrectOpt = answered && i === correctIndex;
          const isWrong = isSelected && !isRight;
          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              disabled={answered}
              className={`w-full text-left px-4 py-3.5 rounded-xl border text-[13px] transition-all duration-200 flex items-center gap-3 ${
                isCorrectOpt ? 'border-sf-success/40 bg-sf-success/8 text-sf-success' :
                isWrong ? 'border-sf-coral/40 bg-sf-coral/8 text-sf-coral' :
                'border-sf-border bg-sf-surface text-sf-text hover:border-sf-accent/30 hover:bg-sf-accent-light'
              } ${answered ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold flex-shrink-0 ${
                isCorrectOpt ? 'bg-sf-success/15 text-sf-success' :
                isWrong ? 'bg-sf-coral/15 text-sf-coral' :
                'bg-sf-elevated text-sf-muted'
              }`}>
                {isCorrectOpt ? '\u2713' : isWrong ? '\u2717' : String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1">{opt}</span>
            </button>
          );
        })}
      </div>
      {answered && q.explanation && (
        <div className={`mt-3 rounded-xl px-4 py-3 text-[12px] leading-relaxed ${
          isRight ? 'bg-sf-success/5 border border-sf-success/15 text-sf-secondary' : 'bg-sf-coral/5 border border-sf-coral/15 text-sf-secondary'
        }`}>
          {q.explanation}
        </div>
      )}
    </div>
  );
}

// Discussions component for lesson view
function DiscussionThread({ conceptId }: { conceptId: string }) {
  const [discussions, setDiscussions] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getDiscussions(conceptId).then((d) => setDiscussions(d.discussions || [])).catch(() => {});
  }, [conceptId]);

  const handlePost = async () => {
    if (!input.trim() || loading) return;
    setLoading(true);
    try {
      const msg = await api.postDiscussion(conceptId, input.trim());
      setDiscussions((prev) => [...prev, msg]);
      setInput('');
    } catch { /* */ }
    setLoading(false);
  };

  return (
    <div className="mt-8 border-t border-sf-border pt-6">
      <div className="flex items-center gap-2 mb-4">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-teal">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
        <h3 className="text-xs font-semibold text-sf-muted uppercase tracking-wider">Discussion</h3>
        <span className="text-[10px] text-sf-muted/30">({discussions.length})</span>
      </div>

      {discussions.length > 0 && (
        <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
          {discussions.map((d) => (
            <div key={d.id} className="bg-sf-elevated border border-sf-border rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-medium text-sf-accent">{d.display_name || 'User'}</span>
                <span className="text-[10px] text-sf-muted/30">{new Date(d.created_at).toLocaleString()}</span>
              </div>
              <p className="text-[13px] text-sf-text leading-relaxed">{d.content}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handlePost()}
          placeholder="Add to the discussion..."
          className="flex-1 bg-sf-elevated border border-sf-border rounded-xl px-4 py-2.5 text-[13px] text-sf-text placeholder:text-sf-muted/25 outline-none focus:border-sf-accent/40 transition-colors"
        />
        <button
          onClick={handlePost}
          disabled={!input.trim() || loading}
          className="px-4 py-2.5 bg-sf-teal/10 text-sf-teal text-[13px] font-medium rounded-xl hover:bg-sf-teal/20 disabled:opacity-30 transition-colors"
        >
          Post
        </button>
      </div>
    </div>
  );
}

type LessonPhase = 'read' | 'quiz' | 'done';

function LessonView({ concept, onBack, onAskJarvis, onExplainThis, onNext, onPrev, currentIndex, totalCount, onComplete }: {
  concept: Concept; onBack: () => void; onAskJarvis: () => void;
  onExplainThis?: (text: string) => void;
  onNext?: () => void; onPrev?: () => void; currentIndex: number; totalCount: number;
  onComplete?: (quizScore: number, quizAnswers: any) => void;
}) {
  const [phase, setPhase] = useState<LessonPhase>('read');
  const [selection, setSelection] = useState<{ text: string; x: number; y: number } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, boolean>>({});
  const [quizLoading, setQuizLoading] = useState(true);
  const [completing, setCompleting] = useState(false);

  // Parse content
  const rawBlocks = (concept as any).content_blocks;
  const contentBlocks = rawBlocks ? (typeof rawBlocks === 'string' ? JSON.parse(rawBlocks) : rawBlocks) : null;
  const diagram = concept.diagram && concept.diagram.nodes?.length > 0 ? concept.diagram : null;
  const keyPoints = typeof concept.key_points === 'string' ? JSON.parse(concept.key_points) : concept.key_points;

  // Load quiz
  useEffect(() => {
    setPhase('read');
    setQuizAnswers({});
    setQuizLoading(true);
    const rawQuiz = (concept as any).quiz_questions;
    const parsed = rawQuiz ? (typeof rawQuiz === 'string' ? JSON.parse(rawQuiz) : rawQuiz) : null;
    if (parsed && Array.isArray(parsed) && parsed.length > 0) {
      setQuizQuestions(parsed);
      setQuizLoading(false);
    } else {
      api.getConceptQuiz(concept.id).then((data) => {
        if (data.source === 'inline') {
          setQuizQuestions(data.questions || []);
        } else {
          setQuizQuestions((data.questions || []).map((q: any) => ({
            type: q.question_type || 'multiple_choice',
            question: q.question_text,
            options: typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []),
            correct_index: (typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || [])).indexOf(q.correct_answer),
            explanation: q.explanation,
          })));
        }
      }).catch(() => setQuizQuestions([])).finally(() => setQuizLoading(false));
    }
  }, [concept.id]);

  // "Explain This" — detect text selection inside lesson content
  useEffect(() => {
    if (!onExplainThis) return;
    const handleMouseUp = (e: MouseEvent) => {
      const sel = window.getSelection();
      const text = sel?.toString().trim();
      if (!text || text.length < 10) {
        setSelection(null);
        return;
      }
      // Only trigger if selection is within the content area
      if (contentRef.current && sel?.anchorNode && contentRef.current.contains(sel.anchorNode)) {
        setSelection({ text, x: e.clientX, y: e.clientY });
      }
    };
    const handleMouseDown = () => setSelection(null);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [onExplainThis]);

  const answeredCount = Object.keys(quizAnswers).length;
  const allAnswered = quizQuestions.length > 0 && answeredCount === quizQuestions.length;
  const quizScore = Object.values(quizAnswers).filter(Boolean).length;
  const quizPct = quizQuestions.length > 0 ? Math.round((quizScore / quizQuestions.length) * 100) : 100;
  const hasQuiz = !quizLoading && quizQuestions.length > 0;

  const handleComplete = async (autoAdvance = false) => {
    setCompleting(true);
    try {
      if (onComplete) await onComplete(quizPct, quizAnswers);
      if (autoAdvance && onNext) {
        onNext();
      } else {
        setPhase('done');
      }
    } catch {}
    setCompleting(false);
  };

  const estMinutes = (concept as any).estimated_minutes || 5;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Lesson header */}
      <div className="flex items-start gap-3 mb-8">
        <button onClick={onBack} className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors mt-0.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-sf-text leading-tight mb-1">{concept.title}</h1>
          <div className="flex items-center gap-3 flex-wrap">
            {concept.topic_title && <span className="text-[12px] text-sf-secondary">{concept.topic_title}</span>}
            <span className="sf-label text-sf-muted">{estMinutes} MIN READ</span>
            {totalCount > 1 && <span className="sf-label text-sf-muted">{currentIndex + 1} / {totalCount}</span>}
          </div>
          {/* Phase indicator */}
          <div className="flex items-center gap-1.5 mt-3">
            <div className={`h-1 flex-1 rounded-full ${phase === 'read' ? 'bg-sf-accent' : 'bg-sf-accent'}`} />
            <div className={`h-1 flex-1 rounded-full ${phase === 'quiz' || phase === 'done' ? 'bg-sf-teal' : 'bg-sf-border'}`} />
            <div className={`h-1 flex-1 rounded-full ${phase === 'done' ? 'bg-emerald-500' : 'bg-sf-border'}`} />
          </div>
        </div>
      </div>

      {/* "Ask about this" floating button */}
      {selection && onExplainThis && (
        <button
          className="fixed z-50 px-3.5 py-2 bg-sf-accent text-white text-[12px] font-semibold rounded-xl shadow-xl shadow-sf-accent/30 flex items-center gap-2 hover:brightness-110 transition-all animate-fade-in-up"
          style={{ left: selection.x - 70, top: selection.y - 48 }}
          onMouseDown={(e) => {
            e.preventDefault();
            onExplainThis(selection.text);
            setSelection(null);
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" />
          </svg>
          Ask about this
        </button>
      )}

      {/* ===== READ PHASE ===== */}
      {phase === 'read' && (
        <div className="animate-fade-in">
          {/* Rich content blocks */}
          <div ref={contentRef}>
          {contentBlocks && contentBlocks.length > 0 ? (
            <ContentBlockRenderer blocks={contentBlocks} />
          ) : (
            <>
              {diagram && <DiagramView diagram={diagram} />}
              <div className="prose prose-invert prose-sm max-w-none prose-p:leading-[1.8] prose-p:text-sf-text/90 prose-code:text-sf-teal prose-headings:text-sf-text prose-strong:text-sf-text mb-6">
                <Markdown remarkPlugins={[remarkGfm]}>{concept.explanation}</Markdown>
              </div>
              {keyPoints && keyPoints.length > 0 && (
                <div className="bg-sf-accent/[0.04] border border-sf-accent/10 rounded-xl p-4 mb-6">
                  <p className="sf-label mb-2.5 text-sf-accent">KEY TAKEAWAYS</p>
                  <ul className="space-y-2">
                    {keyPoints.map((point: string, i: number) => (
                      <li key={i} className="flex items-start gap-2.5 text-[13px] text-sf-text/90 leading-relaxed">
                        <span className="w-5 h-5 rounded-md bg-sf-accent/10 text-sf-accent flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5">{i + 1}</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
          </div>{/* /contentRef */}

          {/* Teach Back */}
          <TeachBack conceptId={concept.id} lessonTitle={concept.title} />

          {/* Connection Bridge */}
          <ConnectionBridge conceptId={concept.id} />

          {/* Bottom actions */}
          <div className="mt-8 flex flex-col gap-3">
            {/* Primary: Complete & auto-advance to next lesson */}
            <button
              onClick={() => handleComplete(!!onNext)}
              disabled={completing}
              className="w-full px-4 py-3.5 bg-sf-accent text-white text-sm font-semibold rounded-xl hover:bg-sf-accent/90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {completing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
              {onNext ? 'Complete & Next' : 'Complete Lesson'}
            </button>

            {/* Secondary: Take quiz (optional) */}
            {hasQuiz && (
              <button
                onClick={() => setPhase('quiz')}
                className="w-full px-4 py-3 bg-sf-surface border border-sf-border text-sf-secondary text-sm font-medium rounded-xl hover:border-sf-accent/30 hover:text-sf-accent transition-all flex items-center justify-center gap-2"
              >
                Test Your Knowledge ({quizQuestions.length} questions)
              </button>
            )}

            <div className="flex gap-2">
              {onPrev && currentIndex > 0 && (
                <button onClick={onPrev} className="flex-1 px-4 py-2.5 bg-sf-surface border border-sf-border rounded-xl text-[13px] text-sf-muted hover:text-sf-text transition-colors">
                  Previous
                </button>
              )}
              <button onClick={onAskJarvis} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-sf-surface border border-sf-border rounded-xl text-[13px] text-sf-muted hover:text-sf-accent transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                Ask AI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== QUIZ PHASE ===== */}
      {phase === 'quiz' && (
        <div className="animate-fade-in">
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-sf-teal/10 border border-sf-teal/15 flex items-center justify-center mx-auto mb-3">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-sf-teal">
                <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-sf-text mb-1">Check Your Understanding</h2>
            <p className="text-[13px] text-sf-secondary">{quizQuestions.length} question{quizQuestions.length !== 1 ? 's' : ''} about this lesson</p>
          </div>

          <div className="space-y-6">
            {quizQuestions.map((q: any, i: number) => (
              <QuizCard key={i} q={q} index={i} onAnswer={(correct) => setQuizAnswers((prev) => ({ ...prev, [i]: correct }))} />
            ))}
          </div>

          {/* Actions — show after 50%+ answered or all answered */}
          {(allAnswered || answeredCount >= Math.ceil(quizQuestions.length / 2)) && (
            <div className="mt-8 animate-fade-in-up">
              {allAnswered && (
                <div className="bg-sf-surface border border-sf-border rounded-xl p-5 text-center mb-4">
                  <p className={`text-3xl font-bold mb-1 ${quizPct >= 80 ? 'text-sf-success' : quizPct >= 50 ? 'text-sf-accent' : 'text-sf-coral'}`}>{quizPct}%</p>
                  <p className="text-[13px] text-sf-secondary">{quizScore} of {quizQuestions.length} correct</p>
                </div>
              )}
              <button
                onClick={() => handleComplete(!!onNext)}
                disabled={completing}
                className="w-full px-4 py-3.5 bg-sf-accent text-white text-sm font-semibold rounded-xl hover:bg-sf-accent/90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
              >
                {completing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
                {allAnswered ? (onNext ? 'Complete & Next' : 'Complete Lesson') : `Continue (${answeredCount}/${quizQuestions.length} answered)`}
              </button>
            </div>
          )}

          {/* Back + skip links */}
          <div className="mt-6 flex items-center justify-between">
            <button onClick={() => setPhase('read')} className="text-[13px] text-sf-muted hover:text-sf-text transition-colors flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
              Back to lesson
            </button>
            <button onClick={() => handleComplete(!!onNext)} className="text-[13px] text-sf-muted hover:text-sf-accent transition-colors">
              Skip quiz
            </button>
          </div>
        </div>
      )}

      {/* ===== DONE PHASE ===== */}
      {phase === 'done' && (
        <div className="animate-fade-in text-center py-8">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/15 flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400"><path d="M20 6 9 17l-5-5" /></svg>
          </div>
          <h2 className="text-xl font-bold text-sf-text mb-1">Lesson Complete</h2>
          {hasQuiz && <p className="text-[13px] text-sf-secondary mb-6">You scored {quizPct}% on the quiz</p>}
          {!hasQuiz && <p className="text-[13px] text-sf-secondary mb-6">Great work! Keep the momentum going.</p>}
          <div className="flex gap-3 justify-center">
            {onNext && (
              <button onClick={onNext} className="px-6 py-2.5 bg-gradient-to-r from-sf-accent to-amber-600 text-sf-bg text-sm font-semibold rounded-xl hover:from-sf-accent/90 hover:to-amber-500 transition-all">
                {currentIndex < totalCount - 1 ? 'Next Lesson' : 'Next Section'}
              </button>
            )}
            <button onClick={onBack} className="px-6 py-2.5 bg-sf-elevated border border-sf-border-sub text-sf-text text-sm rounded-xl hover:bg-sf-border transition-colors">
              Back to Path
            </button>
          </div>
        </div>
      )}

      {/* Discussions — always visible at bottom */}
      {phase !== 'done' && <div className="mt-10"><DiscussionThread conceptId={concept.id} /></div>}
    </div>
  );
}

function QuizView({ questions, index, score, onAnswer, onNext, onBack }: {
  questions: Question[]; index: number; score: number;
  onAnswer: (answer: string) => Promise<any>;
  onNext: () => void; onBack: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [result, setResult] = useState<any>(null);
  const question = questions[index];
  const isFinished = index >= questions.length;

  if (isFinished) {
    const pct = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    return (
      <div className="max-w-lg mx-auto text-center py-12 animate-fade-in-up">
        <div className={`w-24 h-24 rounded-2xl flex items-center justify-center mx-auto mb-5 ${
          pct >= 80 ? 'bg-emerald-500/10 border border-emerald-500/20' : pct >= 50 ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-red-500/10 border border-red-500/20'
        }`}>
          <span className={`text-3xl font-bold ${pct >= 80 ? 'text-emerald-400' : pct >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>{pct}%</span>
        </div>
        <h2 className="text-xl font-semibold text-sf-text mb-1">Quiz Complete</h2>
        <p className="text-sm text-sf-secondary mb-2">{score} of {questions.length} correct</p>
        <p className="text-xs text-sf-muted mb-6">
          {pct >= 80 ? 'Excellent work! You\'ve mastered this topic.' : pct >= 50 ? 'Good effort! Review the material and try again.' : 'Keep studying — you\'ll get there!'}
        </p>
        <button onClick={onBack} className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl hover:from-purple-500 hover:to-blue-500 transition-all text-sm font-medium">
          Back to Path
        </button>
      </div>
    );
  }

  if (!question) return null;

  const options: string[] = typeof question.options === 'string' ? JSON.parse(question.options) : (question.options || []);
  const hasOptions = options.length > 0;
  const qType = question.question_type || 'multiple_choice';

  const handleSelect = async (answer: string) => {
    if (selected) return;
    setSelected(answer);
    const r = await onAnswer(answer);
    setResult(r);
  };

  const handleTextSubmit = async () => {
    if (!textAnswer.trim() || selected) return;
    setSelected(textAnswer.trim());
    const r = await onAnswer(textAnswer.trim());
    setResult(r);
  };

  const handleNext = () => {
    setSelected(null);
    setTextAnswer('');
    setResult(null);
    onNext();
  };

  // For checking correct highlight — normalize comparison
  const isOptionCorrect = (opt: string) => {
    if (!result) return false;
    const correct = question.correct_answer || '';
    return opt === correct || opt.replace(/^[A-D]\)\s*/, '') === correct.replace(/^[A-D]\)\s*/, '');
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <button onClick={onBack} className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-sf-muted font-medium">{index + 1} of {questions.length}</span>
          <span className="text-[11px] text-emerald-400/70 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full">{score} correct</span>
        </div>
      </div>

      {/* Progress */}
      <div className="h-1 bg-sf-border rounded-full mb-8 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-600 to-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${((index) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question type badge */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] font-medium uppercase tracking-wider text-sf-muted bg-sf-elevated px-2 py-0.5 rounded-full">
          {qType === 'true_false' ? 'True or False' : qType === 'fill_blank' ? 'Fill in the Blank' : 'Multiple Choice'}
        </span>
      </div>

      {/* Question */}
      <h2 className="text-[17px] font-semibold text-sf-text mb-6 leading-relaxed">{question.question_text}</h2>

      {/* Options (multiple choice / true false) */}
      {hasOptions ? (
        <div className="space-y-2.5 mb-6">
          {options.map((opt: string, i: number) => {
            const isSelected = selected === opt;
            const isCorrect = result && isOptionCorrect(opt);
            const isWrong = isSelected && result && !result.correct;

            return (
              <button
                key={i}
                onClick={() => handleSelect(opt)}
                disabled={!!selected}
                className={`w-full text-left px-4 py-3.5 rounded-xl border text-[14px] transition-all duration-200 flex items-center gap-3 ${
                  isCorrect ? 'border-emerald-500/40 bg-emerald-500/8 text-sf-success' :
                  isWrong ? 'border-red-500/40 bg-red-500/8 text-sf-error' :
                  isSelected ? 'border-sf-accent/40 bg-sf-accent/8 text-sf-accent' :
                  'border-sf-border bg-sf-elevated text-sf-text hover:border-sf-accent/20 hover:bg-sf-border'
                } ${selected ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold flex-shrink-0 ${
                  isCorrect ? 'bg-emerald-500/20 text-sf-success' :
                  isWrong ? 'bg-red-500/20 text-sf-error' :
                  isSelected ? 'bg-sf-accent/20 text-sf-accent' :
                  'bg-sf-elevated text-sf-muted'
                }`}>
                  {isCorrect ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg>
                  ) : isWrong ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  ) : (
                    String.fromCharCode(65 + i)
                  )}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      ) : (
        /* Text input for fill_blank questions */
        <div className="mb-6">
          <div className="flex gap-2">
            <input
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleTextSubmit()}
              placeholder="Type your answer..."
              disabled={!!selected}
              className="flex-1 bg-sf-elevated border border-sf-border rounded-xl px-4 py-3 text-[14px] text-sf-text placeholder:text-sf-muted/30 outline-none focus:border-sf-accent/40 disabled:opacity-50 transition-colors"
            />
            {!selected && (
              <button
                onClick={handleTextSubmit}
                disabled={!textAnswer.trim()}
                className="px-5 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium rounded-xl hover:from-purple-500 hover:to-blue-500 disabled:opacity-30 transition-all"
              >
                Submit
              </button>
            )}
          </div>
          {selected && result && (
            <p className="text-xs text-sf-muted/50 mt-2">
              Correct answer: <span className="text-emerald-400">{question.correct_answer}</span>
            </p>
          )}
        </div>
      )}

      {/* Result + Explanation */}
      {result && (
        <div className={`rounded-xl p-4 mb-6 border ${
          result.correct ? 'bg-emerald-500/[0.04] border-emerald-500/15' : 'bg-red-500/[0.04] border-red-500/15'
        }`}>
          <div className="flex items-center gap-2 mb-1">
            {result.correct ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400"><path d="M20 6 9 17l-5-5" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-red-400"><path d="M18 6 6 18M6 6l12 12" /></svg>
            )}
            <p className={`text-sm font-semibold ${result.correct ? 'text-emerald-400' : 'text-red-400'}`}>
              {result.correct ? 'Correct!' : 'Not quite'}
            </p>
          </div>
          {(result.explanation || question.explanation) && (
            <p className="text-[13px] text-sf-muted/70 leading-relaxed ml-6">{result.explanation || question.explanation}</p>
          )}
        </div>
      )}

      {/* Next button */}
      {selected && (
        <button
          onClick={handleNext}
          className="w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium rounded-xl hover:from-purple-500 hover:to-blue-500 transition-all"
        >
          {index + 1 < questions.length ? 'Next Question' : 'See Results'}
        </button>
      )}
    </div>
  );
}

function ChatPanel({ onClose }: { onClose: () => void }) {
  const chatMessages = useLearnStore((s) => s.chatMessages);
  const chatStreaming = useLearnStore((s) => s.chatStreaming);
  const sendStudyChat = useLearnStore((s) => s.sendStudyChat);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = () => {
    if (!input.trim() || chatStreaming) return;
    sendStudyChat(input.trim());
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-sf-surface border-l border-sf-border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-sf-border">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-sf-accent animate-pulse" />
          <span className="text-xs font-semibold text-sf-text">Ask AI Tutor</span>
        </div>
        <button onClick={onClose} className="p-1 rounded text-sf-muted hover:text-sf-text">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {chatMessages.length === 0 && (
          <p className="text-xs text-sf-muted text-center mt-8">Ask anything about what you're learning...</p>
        )}
        {chatMessages.map((msg, i) => (
          <div key={i} className={`${msg.role === 'user' ? 'ml-8' : 'mr-4'}`}>
            <div className={`rounded-xl px-3 py-2 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-sf-accent/10 text-sf-text ml-auto'
                : 'bg-sf-elevated text-sf-text border border-sf-border'
            }`}>
              <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-code:text-purple-300">
                <Markdown remarkPlugins={[remarkGfm]}>{msg.content}</Markdown>
              </div>
            </div>
          </div>
        ))}
        {chatStreaming && (
          <div className="flex gap-1 px-3 py-2">
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-3 border-t border-sf-border">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a question..."
            className="flex-1 bg-sf-elevated border border-sf-border rounded-lg px-3 py-2 text-sm text-sf-text placeholder:text-sf-muted outline-none focus:border-sf-accent/50"
            disabled={chatStreaming}
          />
          <button
            onClick={handleSend}
            disabled={chatStreaming || !input.trim()}
            className="p-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors disabled:opacity-30"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CourseDetailPage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const course = useLearnStore((s) => s.activeCourse);
  const concept = useLearnStore((s) => s.activeConcept);
  const quizQuestions = useLearnStore((s) => s.quizQuestions);
  const quizIndex = useLearnStore((s) => s.quizIndex);
  const quizScore = useLearnStore((s) => s.quizScore);
  const loading = useLearnStore((s) => s.loading);
  const loadCourse = useLearnStore((s) => s.loadCourse);
  const loadLesson = useLearnStore((s) => s.loadLesson);
  const loadQuiz = useLearnStore((s) => s.loadQuiz);
  const submitAnswer = useLearnStore((s) => s.submitAnswer);
  const nextQuizQuestion = useLearnStore((s) => s.nextQuizQuestion);
  const pollCourseStatus = useLearnStore((s) => s.pollCourseStatus);
  const clearChat = useLearnStore((s) => s.clearChat);

  const [view, setView] = useState<ViewMode>('path');
  const [chatOpen, setChatOpen] = useState(false);
  const [lessonChatOpen, setLessonChatOpen] = useState(false);
  const [explainText, setExplainText] = useState<string | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  // Attention protection
  const attentionSettings = useAttentionStore((s) => s.settings);
  const loadAttentionSettings = useAttentionStore((s) => s.loadSettings);
  const startHeartbeat = useAttentionStore((s) => s.startHeartbeat);
  const stopHeartbeat = useAttentionStore((s) => s.stopHeartbeat);
  const showBreakOverlay = useAttentionStore((s) => s.showBreakOverlay);
  const showDailyDone = useAttentionStore((s) => s.showDailyDone);
  const activeMinutesToday = useAttentionStore((s) => s.activeMinutesToday);
  const sessionMinutes = useAttentionStore((s) => s.sessionMinutes);
  const dismissBreak = useAttentionStore((s) => s.dismissBreak);
  const recordBreakTaken = useAttentionStore((s) => s.recordBreakTaken);

  useEffect(() => {
    if (isLoaded && isSignedIn && courseId) {
      loadCourse(courseId);
      loadAttentionSettings();
    }
  }, [isLoaded, isSignedIn, courseId]);

  // Start/stop heartbeat when entering/leaving lesson view
  useEffect(() => {
    if (view === 'lesson' || view === 'quiz') {
      startHeartbeat();
    } else {
      stopHeartbeat();
    }
    return () => stopHeartbeat();
  }, [view]);

  useEffect(() => {
    if (course?.status === 'generating') {
      pollCourseStatus(courseId);
    }
  }, [course?.status]);

  // Fetch notes when entering notes view
  useEffect(() => {
    if (view === 'notes' && courseId) {
      api.getNotes(courseId).then(setCourseNotes).catch(() => {});
    }
  }, [view, courseId]);

  const handleNotesSearch = (q: string) => {
    if (notesSearchTimer.current) clearTimeout(notesSearchTimer.current);
    setNotesSearching(true);
    notesSearchTimer.current = setTimeout(async () => {
      try {
        const results = await api.searchNotes(q);
        setNotesSearchResults(results.filter((n) => n.course_id === courseId));
      } catch { /* */ }
      setNotesSearching(false);
    }, 300);
  };

  const [topicConcepts, setTopicConcepts] = useState<Concept[]>([]);
  const [conceptIndex, setConceptIndex] = useState(0);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [notePopup, setNotePopup] = useState<{ conceptId: string; conceptTitle: string } | null>(null);
  const [viewingNote, setViewingNote] = useState<MagicNote | null>(null);

  // Notes tab state
  const [courseNotes, setCourseNotes] = useState<MagicNote[]>([]);
  const [selectedNote, setSelectedNote] = useState<MagicNote | null>(null);
  const [notesSearchResults, setNotesSearchResults] = useState<MagicNote[] | null>(null);
  const [notesSearching, setNotesSearching] = useState(false);
  const notesSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCompleteLesson = async (quizScore: number, quizAnswers: any) => {
    const c = concept;
    if (!c) return;
    try {
      await api.completeLesson({ conceptId: c.id, quizScore, quizAnswers });
      // Refresh course data (so next section unlock is reflected)
      await loadCourse(courseId);
      // Trigger Magic Note popup
      setNotePopup({ conceptId: c.id, conceptTitle: c.title });
    } catch { /* non-fatal */ }
  };

  const handleShareCourse = async () => {
    try {
      const result = await api.shareCourse(courseId);
      setShareCode(result.shareCode);
      setShareModalOpen(true);
    } catch { /* */ }
  };

  const handleStartLesson = async (topicId: string) => {
    setActiveTopicId(topicId);
    try {
      const data = await api.getTopicConcepts(topicId);
      const concepts = data.concepts || [];
      setTopicConcepts(concepts);

      // Find first incomplete lesson (check both mastery and progress), or start at 0 for review
      const firstIncomplete = concepts.findIndex((c: any) =>
        (!c.mastery_level || c.mastery_level === 0) && c.progress_status !== 'completed'
      );
      const startIdx = firstIncomplete >= 0 ? firstIncomplete : 0;
      setConceptIndex(startIdx);

      if (concepts.length > 0) {
        await loadLesson(concepts[startIdx].id);
      }
      setView('lesson');
    } catch { /* */ }
  };

  const handleNextLesson = async () => {
    const next = conceptIndex + 1;
    if (next < topicConcepts.length) {
      // Next lesson in same section
      setConceptIndex(next);
      await loadLesson(topicConcepts[next].id);
    } else if (activeTopicId) {
      // Finished section — fetch fresh course data directly from API
      try {
        // Refresh course so topic statuses reflect any newly unlocked sections
        await loadCourse(courseId);
        const freshCourse = await api.getCourse(courseId);
        const topics = (freshCourse?.topics || []) as Topic[];
        const currentIdx = topics.findIndex((t: Topic) => t.id === activeTopicId);
        if (currentIdx >= 0 && currentIdx < topics.length - 1) {
          const nextTopic = topics[currentIdx + 1];
          await handleStartLesson(nextTopic.id);
        } else {
          // Last section — go back to path
          await loadCourse(courseId);
          handleBack();
        }
      } catch {
        handleBack();
      }
    } else {
      handleBack();
    }
  };

  const handlePrevLesson = async () => {
    const prev = conceptIndex - 1;
    if (prev >= 0) {
      setConceptIndex(prev);
      await loadLesson(topicConcepts[prev].id);
    }
  };

  const handleStartQuiz = (topicId: string) => {
    setActiveTopicId(topicId);
    loadQuiz(topicId);
    setView('quiz');
  };

  const handleStartExercises = (topicId: string) => {
    setActiveTopicId(topicId);
    setView('exercises');
  };

  const handleStartRecall = (topicId: string) => {
    setActiveTopicId(topicId);
    setView('recall');
  };

  const handleBack = () => {
    setView('path');
    clearChat();
    setChatOpen(false);
    setLessonChatOpen(false);
    setExplainText(null);
    // Refresh course data so section progress/lock states are up to date
    loadCourse(courseId);
  };

  if (!course || loading) {
    const isGenerating = course?.status === 'generating';
    return (
      <div className="flex items-center justify-center min-h-full py-20">
        <div className="text-center max-w-sm">
          {isGenerating ? (
            <>
              <div className="relative w-16 h-16 mx-auto mb-5">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-sf-accent to-amber-500 animate-pulse opacity-20" />
                <div className="absolute inset-1 rounded-xl bg-sf-card flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-accent animate-pulse">
                    <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
                  </svg>
                </div>
              </div>
              <h3 className="text-[15px] font-semibold text-sf-text mb-1.5">Building your course</h3>
              <p className="text-[13px] text-sf-secondary mb-4">Researching, structuring lessons, and creating quizzes. This usually takes 1-2 minutes.</p>
              <div className="h-1.5 bg-sf-bg rounded-full overflow-hidden mx-8">
                <div className="h-full bg-gradient-to-r from-sf-accent to-amber-400 rounded-full shimmer w-3/4" />
              </div>
            </>
          ) : (
            <>
              <div className="w-10 h-10 border-2 border-sf-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-sf-muted">Loading...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Main content */}
      <div className={`flex-1 overflow-y-auto px-4 py-6 transition-all ${chatOpen ? 'lg:mr-0' : ''}`}>
        {/* Course header */}
        {view === 'path' && (
          <div className="max-w-3xl mx-auto mb-8">
            <button
              onClick={() => router.push('/learn')}
              className="flex items-center gap-1 text-[12px] text-sf-muted hover:text-sf-text mb-4 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
              All Courses
            </button>
            <h1 className="text-xl font-bold text-sf-text mb-1">{course.title}</h1>
            {course.description && (
              <p className="text-[13px] text-sf-secondary leading-relaxed">{course.description}</p>
            )}
            {/* Overall progress */}
            {course.total_concepts > 0 && (
              <div className="mt-4 bg-sf-card border border-sf-border-sub rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="sf-label text-sf-muted">OVERALL PROGRESS</span>
                  <span className="text-[14px] font-bold text-sf-accent">
                    {Math.round((course.completed_concepts / course.total_concepts) * 100)}%
                  </span>
                </div>
                <div className="h-2 bg-sf-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sf-accent to-amber-500 rounded-full transition-all duration-700"
                    style={{ width: `${Math.round((course.completed_concepts / course.total_concepts) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-[11px] text-sf-secondary">{course.completed_concepts} of {course.total_concepts} lessons</span>
                  <span className="text-[11px] text-sf-muted">{course.topics?.length || 0} sections</span>
                </div>
              </div>
            )}
            <div className="flex items-center gap-4 mt-3 text-xs text-sf-muted">
              {course.total_concepts > 0 && course.completed_concepts === course.total_concepts && (
                <span className="text-emerald-400 font-medium">Course complete!</span>
              )}
              {/* Notes tab */}
              <button
                onClick={() => { setSelectedNote(null); setView('notes'); }}
                className="flex items-center gap-1 text-amber-400 hover:text-amber-300 transition-colors font-medium"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" />
                </svg>
                Notes
              </button>
              {/* Adaptive Engine button */}
              <button
                onClick={() => router.push(`/learn/${courseId}/adaptive`)}
                className="flex items-center gap-1 text-purple-400 hover:text-purple-300 transition-colors font-medium"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
                Adaptive Engine
              </button>
              <button
                onClick={handleShareCourse}
                className="flex items-center gap-1 text-sf-teal hover:text-sf-teal/80 transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                  <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
                </svg>
                Share
              </button>
            </div>
          </div>
        )}

        {/* Learning path */}
        {view === 'path' && course.topics && (
          <div className="max-w-3xl mx-auto flex flex-col items-center pb-12">
            {course.topics.map((topic: Topic, i: number) => (
              <TopicCard
                key={topic.id}
                topic={topic}
                index={i}
                isLast={i === course.topics!.length - 1}
                onStartLesson={handleStartLesson}
                onStartQuiz={handleStartQuiz}
                onStartExercises={handleStartExercises}
                onStartRecall={handleStartRecall}
              />
            ))}
          </div>
        )}

        {/* Exercises view */}
        {view === 'exercises' && activeTopicId && (
          <ExercisesView
            topicId={activeTopicId}
            courseId={courseId}
            onBack={handleBack}
          />
        )}

        {/* Notes view */}
        {view === 'notes' && (
          <div className="max-w-3xl mx-auto">
            {selectedNote ? (
              <NoteViewer
                note={selectedNote}
                onBack={() => setSelectedNote(null)}
                onUpdate={(updated) => {
                  setCourseNotes((prev) => prev.map((n) => n.id === updated.id ? updated : n));
                  setSelectedNote(updated);
                }}
              />
            ) : (
              <>
                <div className="flex items-center gap-3 mb-6">
                  <button onClick={handleBack} className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                  </button>
                  <div>
                    <h2 className="text-lg font-bold text-sf-text">Course Notes</h2>
                    <p className="text-[12px] text-sf-muted">AI-generated summaries from your completed lessons</p>
                  </div>
                </div>
                {courseNotes.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/15 flex items-center justify-center mx-auto mb-4">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-amber-400">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" />
                      </svg>
                    </div>
                    <p className="text-[14px] font-medium text-sf-text mb-1">No notes yet</p>
                    <p className="text-[12px] text-sf-muted">Complete lessons to generate AI study notes</p>
                  </div>
                ) : (
                  <NotesLibrary
                    notes={courseNotes}
                    onSelectNote={setSelectedNote}
                    onSearch={handleNotesSearch}
                    searchResults={notesSearchResults}
                    searching={notesSearching}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Recall practice view */}
        {view === 'recall' && activeTopicId && (
          <RecallPracticeView topicId={activeTopicId} courseId={courseId} onBack={handleBack} />
        )}

        {/* Lesson view */}
        {view === 'lesson' && concept && (
          <LessonView
            concept={concept}
            onBack={handleBack}
            onAskJarvis={() => setLessonChatOpen(true)}
            onExplainThis={(text) => { setExplainText(text); setLessonChatOpen(true); }}
            onNext={handleNextLesson}
            onPrev={handlePrevLesson}
            currentIndex={conceptIndex}
            totalCount={topicConcepts.length}
            onComplete={handleCompleteLesson}
          />
        )}

        {/* Quiz view */}
        {view === 'quiz' && (
          <QuizView
            questions={quizQuestions}
            index={quizIndex}
            score={quizScore}
            onAnswer={(answer) => {
              const q = quizQuestions[quizIndex];
              return submitAnswer(q.id, answer, q.id);
            }}
            onNext={nextQuizQuestion}
            onBack={handleBack}
          />
        )}
      </div>

      {/* Lesson AI Tutor sidebar (lesson view) */}
      {view === 'lesson' && concept && (
        <LessonChat
          conceptId={concept.id}
          lessonTitle={concept.title}
          explainText={explainText}
          onClearExplain={() => setExplainText(null)}
          isOpen={lessonChatOpen}
          onToggle={() => setLessonChatOpen((v) => !v)}
        />
      )}

      {/* Legacy course chat sidebar (quiz / other views) */}
      {chatOpen && view !== 'lesson' && (
        <div className="w-80 lg:w-96 flex-shrink-0">
          <ChatPanel onClose={() => setChatOpen(false)} />
        </div>
      )}

      {/* Chat FAB — show when lesson chat is closed during lesson view */}
      {view === 'lesson' && !lessonChatOpen && (
        <button
          onClick={() => setLessonChatOpen(true)}
          className="fixed bottom-6 right-6 w-12 h-12 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-900/30 flex items-center justify-center hover:scale-105 transition-transform z-30"
          title="Ask AI Tutor"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        </button>
      )}

      {/* Magic Note popup (appears after lesson completion) */}
      {notePopup && (
        <NotePopup
          conceptId={notePopup.conceptId}
          conceptTitle={notePopup.conceptTitle}
          onView={(note) => {
            setNotePopup(null);
            setCourseNotes((prev) => {
              const exists = prev.some((n) => n.id === note.id);
              return exists ? prev : [note, ...prev];
            });
            setSelectedNote(note);
            setView('notes');
          }}
          onDismiss={() => setNotePopup(null)}
        />
      )}

      {/* Attention: Break Overlay */}
      {showBreakOverlay && attentionSettings && (
        <BreakOverlay
          breakDurationMinutes={attentionSettings.break_duration_minutes}
          sessionMinutes={sessionMinutes}
          onResume={dismissBreak}
          onBreakTaken={recordBreakTaken}
        />
      )}

      {/* Attention: Daily Done Screen */}
      {showDailyDone && attentionSettings && (
        <DailyDoneScreen
          activeMinutesToday={activeMinutesToday}
          dailyLimitMinutes={attentionSettings.daily_limit_minutes}
          onGoToDashboard={() => router.push('/dashboard')}
        />
      )}

      {/* Share Modal */}
      {shareModalOpen && shareCode && (
        <>
          <div className="fixed inset-0 bg-black/60 z-50" onClick={() => setShareModalOpen(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div className="bg-sf-card border border-sf-border rounded-2xl p-6 w-[380px] pointer-events-auto shadow-2xl">
              <h3 className="text-lg font-semibold text-sf-text mb-2">Share Course</h3>
              <p className="text-sm text-sf-muted mb-4">Share this code with others so they can join your course.</p>
              <div className="bg-sf-bg border border-sf-border-sub rounded-xl p-4 text-center mb-4">
                <p className="text-2xl font-mono font-bold text-sf-accent tracking-[0.3em]">{shareCode}</p>
              </div>
              <div className="bg-sf-bg border border-sf-border-sub rounded-xl p-3 mb-4">
                <p className="text-xs text-sf-muted mb-1">Share link:</p>
                <p className="text-[12px] text-sf-text font-mono break-all">{typeof window !== 'undefined' ? window.location.origin : ''}/learn/join/{shareCode}</p>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/learn/join/${shareCode}`);
                  setShareModalOpen(false);
                }}
                className="w-full px-4 py-2.5 bg-sf-accent/10 text-sf-accent text-sm font-medium rounded-xl hover:bg-sf-accent/20 transition-colors"
              >
                Copy Link & Close
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
