'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { InteractiveProofConfig, InteractiveProofAnswer } from '../../schemas/plugins/interactive-proof.schema.js';
import type { ProofStepSchema } from '../../schemas/plugins/interactive-proof.schema.js';
import type { z } from 'zod';

type ProofStep = z.infer<typeof ProofStepSchema>;

let katexRenderToString: ((latex: string, opts: object) => string) | null = null;
async function loadKaTeX() {
  if (katexRenderToString) return;
  try {
    const katex = await import('katex');
    katexRenderToString = katex.default.renderToString;
  } catch {}
}

function KaTeX({ latex }: { latex: string }) {
  const [html, setHtml] = useState(latex);
  useEffect(() => {
    loadKaTeX().then(() => {
      if (katexRenderToString) {
        try {
          setHtml(katexRenderToString(latex, { throwOnError: false, displayMode: false }));
        } catch {}
      }
    });
  }, [latex]);
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export function InteractiveProofRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<InteractiveProofConfig, InteractiveProofAnswer>) {
  const { config } = definition;
  const steps: ProofStep[] = state.currentAnswer?.steps ??
    config.stepTemplate.map((t) => ({
      id: t.id,
      statementLatex: t.statementLatex ?? '',
      justificationRuleId: t.justificationRuleId ?? '',
      dependsOn: t.dependsOn,
    }));

  const updateStep = (i: number, partial: Partial<ProofStep>) => {
    if (isReadOnly) return;
    const newSteps = steps.map((s, idx) => idx === i ? { ...s, ...partial } : s);
    onAnswerChange({ steps: newSteps });
  };

  const getStepStatus = (i: number) => {
    if (!state.lastResult) return 'neutral';
    const id = config.stepTemplate[i]?.id;
    const item = state.lastResult.breakdown?.find((b) => b.id === id);
    return item?.correct ? 'correct' : 'wrong';
  };

  return (
    <div className="space-y-4">
      {/* Theorem */}
      <div className="rounded-xl border border-sf-border bg-sf-surface p-4">
        <p className="sf-label mb-2">Prove:</p>
        <div className="text-center text-lg py-2">
          <KaTeX latex={config.theoremLatex} />
        </div>
      </div>

      {/* Premises */}
      {config.premisesLatex.length > 0 && (
        <div className="rounded-xl border border-sf-border-sub bg-sf-surface p-3.5">
          <p className="sf-label mb-2">Given:</p>
          <div className="space-y-1">
            {config.premisesLatex.map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="sf-label text-sf-accent w-6 text-right">P{i + 1}</span>
                <KaTeX latex={p} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Proof steps */}
      <div className="space-y-2">
        <p className="sf-label">Proof Steps</p>
        {config.stepTemplate.map((template, i) => {
          const step = steps[i];
          const status = getStepStatus(i);
          const isFixed = !!(template.statementLatex && template.justificationRuleId);

          return (
            <div
              key={template.id}
              className={`rounded-xl border p-3.5 transition-colors
                ${status === 'correct' ? 'border-sf-success bg-sf-success/5' :
                  status === 'wrong' ? 'border-sf-coral bg-sf-coral/5' :
                  'border-sf-border bg-sf-surface'}`}
            >
              <div className="flex items-start gap-3">
                <span className="sf-label text-sf-accent w-6 text-right mt-2.5">{i + 1}</span>
                <div className="flex-1 space-y-2">
                  {/* Statement */}
                  <div>
                    <label className="sf-label block mb-1">Statement</label>
                    {template.statementLatex ? (
                      <div className="px-3 py-2 rounded-lg bg-sf-elevated text-sm">
                        <KaTeX latex={template.statementLatex} />
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={step?.statementLatex ?? ''}
                        onChange={(e) => updateStep(i, { statementLatex: e.target.value })}
                        disabled={isReadOnly}
                        placeholder="Enter LaTeX statement…"
                        className="w-full h-8 px-3 rounded-lg border border-sf-border bg-sf-bg font-mono text-sm focus:outline-none focus:border-sf-accent disabled:opacity-60"
                      />
                    )}
                  </div>
                  {/* Justification */}
                  <div>
                    <label className="sf-label block mb-1">Justification</label>
                    {template.justificationRuleId ? (
                      <div className="px-3 py-1.5 rounded-lg bg-sf-elevated text-sm text-sf-secondary">
                        {config.availableRules.find((r) => r.id === template.justificationRuleId)?.name ?? template.justificationRuleId}
                      </div>
                    ) : (
                      <select
                        value={step?.justificationRuleId ?? ''}
                        onChange={(e) => updateStep(i, { justificationRuleId: e.target.value })}
                        disabled={isReadOnly}
                        className="w-full h-8 px-3 rounded-lg border border-sf-border bg-sf-bg text-sm text-sf-text focus:outline-none focus:border-sf-accent disabled:opacity-60"
                      >
                        <option value="">Select a rule…</option>
                        {config.availableRules.map((rule) => (
                          <option key={rule.id} value={rule.id}>{rule.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Available rules reference */}
      <details className="rounded-xl border border-sf-border overflow-hidden">
        <summary className="px-4 py-2.5 bg-sf-elevated cursor-pointer sf-label text-sf-secondary hover:text-sf-text transition-colors">
          Available Inference Rules
        </summary>
        <div className="divide-y divide-sf-border-sub">
          {config.availableRules.map((rule) => (
            <div key={rule.id} className="px-4 py-2.5 flex items-start gap-3">
              <span className="font-medium text-sm text-sf-accent w-40 shrink-0">{rule.name}</span>
              <div>
                <KaTeX latex={rule.latex} />
                <p className="text-xs text-sf-muted mt-0.5">{rule.description}</p>
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
