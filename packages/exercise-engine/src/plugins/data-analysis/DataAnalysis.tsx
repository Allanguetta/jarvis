'use client';

import React, { useMemo, useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { DataAnalysisConfig, DataAnalysisAnswer } from '../../schemas/plugins/data-analysis.schema.js';

type ParsedRow = Record<string, string | number>;

function parseCSV(csv: string): ParsedRow[] {
  const lines = csv.trim().split('\n');
  const headers = lines[0]?.split(',').map((h) => h.trim()) ?? [];
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    return Object.fromEntries(
      headers.map((h, i) => [h, isNaN(Number(vals[i])) ? vals[i] ?? '' : Number(vals[i])]),
    ) as ParsedRow;
  });
}

export function DataAnalysisRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<DataAnalysisConfig, DataAnalysisAnswer>) {
  const { config } = definition;
  const questionAnswers = state.currentAnswer?.questionAnswers ?? {};
  const charts = state.currentAnswer?.charts ?? [];

  const [activeTab, setActiveTab] = useState<'data' | 'analyze'>('data');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const rows = useMemo(() => {
    const parsed = config.dataset.format === 'csv'
      ? parseCSV(config.dataset.data)
      : JSON.parse(config.dataset.data) as ParsedRow[];
    if (!sortCol) return parsed;
    return [...parsed].sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [config.dataset, sortCol, sortDir]);

  const columns = config.dataset.columns.map((c) => c.name);

  const update = (partial: Partial<DataAnalysisAnswer>) => {
    onAnswerChange({
      questionAnswers,
      charts,
      ...partial,
    });
  };

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  return (
    <div className="space-y-3">
      {/* Dataset info */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-sf-text">{config.dataset.name}</p>
          {config.dataset.description && (
            <p className="text-xs text-sf-muted">{config.dataset.description}</p>
          )}
        </div>
        <span className="sf-label">{rows.length} rows × {columns.length} cols</span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-sf-border">
        {(['data', 'analyze'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm capitalize -mb-px transition-colors
              ${activeTab === tab
                ? 'border-b-2 border-sf-accent text-sf-accent font-medium'
                : 'text-sf-muted hover:text-sf-secondary'}`}
          >
            {tab === 'data' ? 'Dataset' : 'Questions'}
          </button>
        ))}
      </div>

      {activeTab === 'data' && (
        <div className="overflow-x-auto rounded-xl border border-sf-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-sf-elevated border-b border-sf-border">
                {columns.map((col) => (
                  <th
                    key={col}
                    onClick={() => toggleSort(col)}
                    className="px-3 py-2 text-left sf-label cursor-pointer hover:text-sf-text transition-colors select-none"
                  >
                    {col}
                    {sortCol === col && (
                      <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-sf-border-sub">
              {rows.slice(0, 20).map((row, i) => (
                <tr key={i} className="hover:bg-sf-elevated/50 transition-colors">
                  {columns.map((col) => (
                    <td key={col} className="px-3 py-1.5 text-sf-secondary font-mono">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 20 && (
            <div className="px-3 py-2 text-xs text-sf-muted bg-sf-elevated border-t border-sf-border">
              Showing 20/{rows.length} rows
            </div>
          )}
        </div>
      )}

      {activeTab === 'analyze' && (
        <div className="space-y-4">
          {config.questions.map((q) => {
            const status = state.lastResult?.breakdown?.find((b) => b.id === q.id);
            return (
              <div key={q.id} className={`rounded-xl border p-3.5 transition-colors
                ${status?.correct ? 'border-sf-success bg-sf-success/5' :
                  status ? 'border-sf-coral bg-sf-coral/5' : 'border-sf-border bg-sf-surface'}`}>
                <p className="text-sm font-medium text-sf-text mb-2">{q.question}</p>
                <textarea
                  value={questionAnswers[q.id] ?? ''}
                  onChange={(e) => update({ questionAnswers: { ...questionAnswers, [q.id]: e.target.value } })}
                  disabled={isReadOnly}
                  rows={3}
                  placeholder="Analyze the data and describe what you observe…"
                  className="w-full px-3 py-2 rounded-lg border border-sf-border bg-sf-bg text-sm text-sf-text resize-none focus:outline-none focus:border-sf-accent disabled:opacity-60"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
