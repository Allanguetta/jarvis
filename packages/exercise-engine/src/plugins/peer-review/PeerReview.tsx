'use client';

import React from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { PeerReviewConfig, PeerReviewAnswer } from '../../schemas/plugins/peer-review.schema.js';

export function PeerReviewRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<PeerReviewConfig, PeerReviewAnswer>) {
  const { config } = definition;
  const rubricScores = state.currentAnswer?.rubricScores ?? {};
  const writtenFeedback = state.currentAnswer?.writtenFeedback ?? '';
  const wordCount = writtenFeedback.trim().split(/\s+/).filter(Boolean).length;

  const update = (partial: Partial<PeerReviewAnswer>) => {
    onAnswerChange({
      rubricScores,
      writtenFeedback,
      ...partial,
    });
  };

  const setRubricScore = (criterionId: string, score: number) => {
    if (isReadOnly) return;
    update({ rubricScores: { ...rubricScores, [criterionId]: score } });
  };

  return (
    <div className="space-y-4">
      {/* Submission to review */}
      <div className="rounded-xl border border-sf-border overflow-hidden">
        <div className="px-4 py-2 bg-sf-elevated border-b border-sf-border sf-label">
          Submission Under Review
        </div>
        <div className={`p-4 max-h-52 overflow-y-auto ${
          config.submissionType === 'code'
            ? 'font-mono text-sm bg-sf-bg whitespace-pre-wrap'
            : 'text-sm text-sf-text leading-relaxed'
        }`}>
          {config.submissionContent}
        </div>
      </div>

      {/* Rubric */}
      <div className="space-y-3">
        <h3 className="sf-label">Evaluation Rubric</h3>
        {config.rubric.map((criterion) => {
          const score = rubricScores[criterion.id] ?? 0;
          return (
            <div key={criterion.id} className="rounded-xl border border-sf-border p-3.5">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <p className="text-sm font-medium text-sf-text">{criterion.label}</p>
                  <p className="text-xs text-sf-secondary mt-0.5">{criterion.description}</p>
                </div>
                <span className="sf-label shrink-0">{score}/{criterion.maxPoints}pts</span>
              </div>
              {/* Score selector */}
              <div className="flex gap-1.5">
                {Array.from({ length: criterion.maxPoints + 1 }, (_, i) => i).map((pt) => (
                  <button
                    key={pt}
                    onClick={() => setRubricScore(criterion.id, pt)}
                    disabled={isReadOnly}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors disabled:cursor-default
                      ${score === pt
                        ? 'bg-sf-accent text-white'
                        : 'border border-sf-border text-sf-secondary hover:border-sf-accent/40 hover:text-sf-accent'
                      }`}
                  >
                    {pt}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Written feedback */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="sf-label">Written Feedback</label>
          <span className={`text-xs ${wordCount < config.minFeedbackWords ? 'text-sf-coral' : 'text-sf-success'}`}>
            {wordCount}/{config.minFeedbackWords} words minimum
          </span>
        </div>
        <textarea
          value={writtenFeedback}
          onChange={(e) => update({ writtenFeedback: e.target.value })}
          disabled={isReadOnly}
          rows={5}
          placeholder={`Provide constructive feedback on this ${config.submissionType}. Be specific about what works well and what could be improved.`}
          className="w-full px-3.5 py-3 rounded-xl border border-sf-border bg-sf-surface text-sm text-sf-text leading-relaxed resize-y focus:outline-none focus:border-sf-accent focus:ring-1 focus:ring-sf-accent/20 disabled:opacity-60 disabled:cursor-default"
        />
      </div>
    </div>
  );
}
