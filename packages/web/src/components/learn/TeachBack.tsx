'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface Evaluation {
  id: string;
  accuracy: number;
  completeness: number;
  clarity: number;
  overallScore: number;
  feedback: string;
  misconceptions: string[];
  xpEarned: number;
}

interface TeachBackProps {
  conceptId: string;
  lessonTitle: string;
}

function ScoreBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] text-sf-muted w-24 text-right">{label}</span>
      <div className="flex-1 h-2 bg-sf-elevated rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-[12px] font-semibold text-sf-text w-8">{score}</span>
    </div>
  );
}

export default function TeachBack({ conceptId, lessonTitle }: TeachBackProps) {
  const [expanded, setExpanded] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [pastAttempts, setPastAttempts] = useState<any[]>([]);

  // Load past attempts
  useEffect(() => {
    if (!expanded) return;
    api.getTeachBackHistory(conceptId).then(({ attempts }) => {
      setPastAttempts(attempts || []);
    }).catch(() => {});
  }, [expanded, conceptId]);

  const handleSubmit = async () => {
    if (!explanation.trim() || explanation.trim().length < 20 || loading) return;
    setLoading(true);
    setEvaluation(null);

    try {
      const result = await api.submitTeachBack(conceptId, explanation.trim());
      setEvaluation(result);
      // Add to past attempts
      setPastAttempts((prev) => [result, ...prev]);
    } catch {
      // error
    }
    setLoading(false);
  };

  const handleReset = () => {
    setExplanation('');
    setEvaluation(null);
  };

  const overallColor = evaluation
    ? evaluation.overallScore >= 80 ? 'text-emerald-500' : evaluation.overallScore >= 50 ? 'text-amber-500' : 'text-rose-500'
    : '';

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="w-full mt-6 px-4 py-3.5 bg-gradient-to-r from-teal-600/10 to-purple-600/10 border border-teal-500/15 rounded-xl text-left hover:border-teal-500/30 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 flex items-center justify-center group-hover:scale-105 transition-transform">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-teal-500">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-sf-text">Teach This Concept</p>
            <p className="text-[11px] text-sf-muted/50">Explain it in your own words to test your understanding</p>
          </div>
          {pastAttempts.length > 0 && (
            <span className="ml-auto text-[10px] text-teal-500/60 bg-teal-500/10 px-2 py-0.5 rounded-full">
              {pastAttempts.length} attempt{pastAttempts.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </button>
    );
  }

  return (
    <div className="mt-6 border border-teal-500/15 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-teal-500/5 border-b border-teal-500/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-teal-500">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          <span className="text-[13px] font-semibold text-sf-text">Teach Back: {lessonTitle}</span>
        </div>
        <button onClick={() => setExpanded(false)} className="text-sf-muted/40 hover:text-sf-muted transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="p-4">
        {!evaluation ? (
          <>
            <p className="text-[12px] text-sf-secondary mb-3 leading-relaxed">
              Pretend you're explaining this concept to a friend who knows nothing about it. Use your own words — don't just repeat the lesson. The AI will evaluate your accuracy, completeness, and clarity.
            </p>

            <textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="In my own words, this concept is about..."
              rows={5}
              disabled={loading}
              className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-3 text-[13px] text-sf-text placeholder:text-sf-muted/25 outline-none focus:border-teal-500/30 resize-none leading-relaxed disabled:opacity-50 transition-colors"
            />

            <div className="flex items-center justify-between mt-3">
              <span className="text-[10px] text-sf-muted/30">
                {explanation.length < 20 ? `${20 - explanation.length} more characters needed` : `${explanation.length} characters`}
              </span>
              <button
                onClick={handleSubmit}
                disabled={explanation.trim().length < 20 || loading}
                className="px-5 py-2 bg-teal-600 text-white text-[13px] font-semibold rounded-xl hover:bg-teal-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  'Submit Explanation'
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="animate-fade-in">
            {/* Overall score */}
            <div className="text-center mb-5">
              <p className={`text-4xl font-bold ${overallColor}`}>{evaluation.overallScore}</p>
              <p className="text-[11px] text-sf-muted mt-0.5">Overall Score</p>
              {evaluation.xpEarned > 0 && (
                <p className="text-[11px] text-emerald-500 mt-1 font-semibold">+{evaluation.xpEarned} XP earned!</p>
              )}
            </div>

            {/* Score bars */}
            <div className="space-y-2.5 mb-5">
              <ScoreBar label="Accuracy" score={evaluation.accuracy} color="bg-blue-500" />
              <ScoreBar label="Completeness" score={evaluation.completeness} color="bg-purple-500" />
              <ScoreBar label="Clarity" score={evaluation.clarity} color="bg-teal-500" />
            </div>

            {/* Feedback */}
            <div className="bg-sf-elevated border border-sf-border rounded-xl px-4 py-3 mb-4">
              <p className="text-[10px] text-sf-muted/40 uppercase tracking-wider mb-1 font-semibold">Feedback</p>
              <p className="text-[13px] text-sf-text/90 leading-relaxed">{evaluation.feedback}</p>
            </div>

            {/* Misconceptions */}
            {evaluation.misconceptions.length > 0 && (
              <div className="bg-rose-500/5 border border-rose-500/15 rounded-xl px-4 py-3 mb-4">
                <p className="text-[10px] text-rose-500/60 uppercase tracking-wider mb-1.5 font-semibold">Things to Review</p>
                <ul className="space-y-1">
                  {evaluation.misconceptions.map((m, i) => (
                    <li key={i} className="text-[12px] text-sf-secondary leading-relaxed flex items-start gap-2">
                      <span className="text-rose-500/50 mt-0.5">-</span>
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Try again */}
            <button
              onClick={handleReset}
              className="w-full px-4 py-2.5 bg-sf-elevated border border-sf-border text-sf-secondary text-[13px] font-medium rounded-xl hover:border-teal-500/25 hover:text-teal-500 transition-all"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
