'use client';

import { useState, useRef } from 'react';
import { api } from '@/lib/api';
import type { RetrievalPrompt, RetrievalEvaluation } from '@jarvis/shared';

interface RecallPracticeViewProps {
  topicId: string;
  courseId: string;
  onBack: () => void;
}

type Phase = 'loading' | 'writing' | 'evaluating' | 'results';

export default function RecallPracticeView({ topicId, courseId, onBack }: RecallPracticeViewProps) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [prompts, setPrompts] = useState<RetrievalPrompt[]>([]);
  const [sessionId, setSessionId] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<RetrievalEvaluation[]>([]);
  const [totalCoverage, setTotalCoverage] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Generate prompts on mount
  const initialized = useRef(false);
  if (!initialized.current) {
    initialized.current = true;
    api.generateRetrievalPrompts(topicId).then((data) => {
      setPrompts(data.promptSet.prompts);
      setSessionId(data.sessionId);
      setPhase('writing');
    }).catch(() => {
      setError('Failed to generate recall prompts. Try again.');
      setPhase('loading');
    });
  }

  const currentPrompt = prompts[currentIndex];
  const currentResponse = currentPrompt ? (responses[currentPrompt.id] || '') : '';

  const handleResponseChange = (text: string) => {
    if (!currentPrompt) return;
    setResponses((prev) => ({ ...prev, [currentPrompt.id]: text }));
  };

  const handleNext = () => {
    if (currentIndex < prompts.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setTimeout(() => textareaRef.current?.focus(), 50);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSubmit = async () => {
    setPhase('evaluating');
    try {
      const responseArray = prompts.map((p) => ({
        promptId: p.id,
        text: (responses[p.id] || '').slice(0, 2000),
      }));
      const result = await api.evaluateRetrieval(sessionId, responseArray);
      setEvaluations(result.evaluations);
      setTotalCoverage(result.totalCoverage);
      setXpEarned(result.xpEarned);
      setPhase('results');
    } catch {
      setError('Failed to evaluate responses. Try again.');
      setPhase('writing');
    }
  };

  const handlePracticeAgain = () => {
    setResponses({});
    setCurrentIndex(0);
    setEvaluations([]);
    setPhase('loading');
    initialized.current = false;
    api.generateRetrievalPrompts(topicId).then((data) => {
      setPrompts(data.promptSet.prompts);
      setSessionId(data.sessionId);
      setPhase('writing');
    }).catch(() => setError('Failed to reload prompts.'));
  };

  const coverageColor = (pct: number) =>
    pct >= 70 ? 'text-emerald-500' : pct >= 50 ? 'text-amber-500' : 'text-sf-coral';
  const coverageBg = (pct: number) =>
    pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-sf-coral';

  // ===== LOADING =====
  if (phase === 'loading' && !error) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="w-12 h-12 border-2 border-sf-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-sf-muted">Preparing recall prompts...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-sf-coral mb-4">{error}</p>
        <button onClick={onBack} className="text-sm text-sf-accent hover:text-sf-accent/80">Back</button>
      </div>
    );
  }

  // ===== WRITING PHASE =====
  if (phase === 'writing' && currentPrompt) {
    return (
      <div className="max-w-2xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={onBack} className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          </button>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-sf-text">Recall Practice</h2>
            <p className="text-[12px] text-sf-muted">Write what you remember — no peeking!</p>
          </div>
          <span className="text-[12px] text-sf-muted font-medium bg-sf-elevated px-3 py-1 rounded-lg">
            {currentIndex + 1} / {prompts.length}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-sf-elevated rounded-full overflow-hidden mb-8">
          <div
            className="h-full bg-gradient-to-r from-sf-accent to-amber-500 rounded-full transition-all duration-500"
            style={{ width: `${((currentIndex) / prompts.length) * 100}%` }}
          />
        </div>

        {/* Prompt card */}
        <div className="bg-sf-card border border-sf-border-sub rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-sf-accent/10 border border-sf-accent/20 flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-sf-accent">
                <path d="M12 2a7 7 0 017 7c0 3-2 5-4 6.5V17H9v-1.5C7 14 5 12 5 9a7 7 0 017-7z" />
                <path d="M9 21h6M10 17v4M14 17v4" />
              </svg>
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-sf-text">{currentPrompt.heading}</h3>
              <p className="text-[13px] text-sf-secondary mt-1">{currentPrompt.description}</p>
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={currentResponse}
            onChange={(e) => handleResponseChange(e.target.value)}
            placeholder="Write everything you remember about this topic..."
            autoFocus
            maxLength={2000}
            className="w-full h-40 bg-sf-bg border border-sf-border rounded-xl px-4 py-3 text-[14px] text-sf-text placeholder:text-sf-muted/30 outline-none focus:border-sf-accent/40 resize-none transition-colors"
          />
          <div className="flex items-center justify-between mt-2">
            <p className="text-[11px] text-sf-muted/40">{currentResponse.length} / 2000</p>
            <p className="text-[11px] text-sf-muted/40">Don't worry about perfection — just write what comes to mind</p>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-3">
          {currentIndex > 0 && (
            <button
              onClick={handlePrev}
              className="px-5 py-3 bg-sf-surface border border-sf-border rounded-xl text-[13px] text-sf-muted hover:text-sf-text transition-colors"
            >
              Previous
            </button>
          )}
          <button
            onClick={handleNext}
            className="flex-1 px-5 py-3 bg-sf-accent text-white text-[14px] font-semibold rounded-xl hover:bg-sf-accent/90 transition-colors"
          >
            {currentIndex < prompts.length - 1 ? 'Next Topic' : 'Submit for Review'}
          </button>
        </div>

        {/* Skip option */}
        {currentIndex < prompts.length - 1 && (
          <button
            onClick={() => { setCurrentIndex(currentIndex + 1); }}
            className="w-full mt-2 text-[12px] text-sf-muted/50 hover:text-sf-muted transition-colors py-2"
          >
            Skip this one
          </button>
        )}
      </div>
    );
  }

  // ===== EVALUATING PHASE =====
  if (phase === 'evaluating') {
    return (
      <div className="max-w-2xl mx-auto text-center py-16 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-sf-accent/10 border border-sf-accent/15 flex items-center justify-center mx-auto mb-5">
          <div className="w-7 h-7 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
        </div>
        <h3 className="text-[15px] font-semibold text-sf-text mb-2">Analyzing your recall...</h3>
        <p className="text-[13px] text-sf-secondary">AI is comparing your responses with the lesson content</p>
      </div>
    );
  }

  // ===== RESULTS PHASE =====
  if (phase === 'results') {
    // Collect all missed concepts across prompts
    const allMissed = [...new Set(evaluations.flatMap((e) => e.missed_concepts))];

    return (
      <div className="max-w-2xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          <div className={`w-20 h-20 rounded-2xl ${totalCoverage >= 70 ? 'bg-emerald-500/10 border-emerald-500/15' : totalCoverage >= 50 ? 'bg-amber-500/10 border-amber-500/15' : 'bg-sf-coral/10 border-sf-coral/15'} border flex items-center justify-center mx-auto mb-4`}>
            <span className={`text-3xl font-bold ${coverageColor(totalCoverage)}`}>{totalCoverage}%</span>
          </div>
          <h2 className="text-xl font-bold text-sf-text mb-1">Here's what stuck</h2>
          <p className="text-[13px] text-sf-secondary">
            {totalCoverage >= 70 ? 'Great recall! The material is sticking well.' :
             totalCoverage >= 50 ? 'Good effort! Some areas to revisit.' :
             'Keep at it — each practice session strengthens your memory.'}
          </p>
          {xpEarned > 0 && (
            <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-sf-accent/10 border border-sf-accent/15 rounded-lg">
              <span className="text-sm">+{xpEarned}</span>
              <span className="text-[11px] text-sf-accent font-medium">XP earned</span>
            </div>
          )}
        </div>

        {/* Per-prompt results */}
        <div className="space-y-4 mb-8">
          {evaluations.map((evaluation, i) => {
            const prompt = prompts.find((p) => p.id === evaluation.prompt_id) || prompts[i];
            return (
              <div key={evaluation.prompt_id || i} className="bg-sf-card border border-sf-border-sub rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[14px] font-semibold text-sf-text">{prompt?.heading || `Topic ${i + 1}`}</h4>
                  <span className={`text-[13px] font-bold ${coverageColor(evaluation.coverage_pct)}`}>
                    {evaluation.coverage_pct}%
                  </span>
                </div>

                {/* Coverage bar */}
                <div className="h-2 bg-sf-elevated rounded-full overflow-hidden mb-4">
                  <div
                    className={`h-full ${coverageBg(evaluation.coverage_pct)} rounded-full transition-all duration-700`}
                    style={{ width: `${evaluation.coverage_pct}%` }}
                  />
                </div>

                {/* Recalled concepts */}
                {evaluation.recalled_concepts.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[11px] font-medium text-emerald-500/70 uppercase tracking-wider mb-1.5">Recalled</p>
                    <div className="flex flex-wrap gap-1.5">
                      {evaluation.recalled_concepts.map((c, j) => (
                        <span key={j} className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/15 text-emerald-500 text-[11px] rounded-lg">{c}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missed concepts */}
                {evaluation.missed_concepts.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[11px] font-medium text-amber-500/70 uppercase tracking-wider mb-1.5">To revisit</p>
                    <div className="flex flex-wrap gap-1.5">
                      {evaluation.missed_concepts.map((c, j) => (
                        <span key={j} className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/15 text-amber-500 text-[11px] rounded-lg">{c}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Accuracy issues */}
                {evaluation.accuracy_issues.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[11px] font-medium text-sf-coral/70 uppercase tracking-wider mb-1.5">Heads up</p>
                    {evaluation.accuracy_issues.map((issue, j) => (
                      <p key={j} className="text-[12px] text-sf-coral/80 leading-relaxed">{issue}</p>
                    ))}
                  </div>
                )}

                {/* AI Feedback */}
                <p className="text-[13px] text-sf-secondary leading-relaxed mt-3 pt-3 border-t border-sf-border">
                  {evaluation.feedback}
                </p>
              </div>
            );
          })}
        </div>

        {/* What to revisit summary */}
        {allMissed.length > 0 && (
          <div className="bg-amber-500/[0.04] border border-amber-500/10 rounded-2xl p-5 mb-8">
            <h4 className="text-[13px] font-semibold text-amber-500 mb-3">What to revisit</h4>
            <ul className="space-y-1.5">
              {allMissed.slice(0, 8).map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-[12px] text-sf-secondary">
                  <span className="text-amber-500 mt-0.5">-</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handlePracticeAgain}
            className="flex-1 px-5 py-3 bg-sf-accent text-white text-[14px] font-semibold rounded-xl hover:bg-sf-accent/90 transition-colors"
          >
            Practice Again
          </button>
          <button
            onClick={onBack}
            className="px-5 py-3 bg-sf-surface border border-sf-border rounded-xl text-[13px] text-sf-secondary hover:text-sf-text transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return null;
}
