'use client';

import { useState, useRef, useEffect } from 'react';
import type { MagicNote } from '@jarvis/shared';
import { api } from '@/lib/api';

interface NoteViewerProps {
  note: MagicNote;
  onBack: () => void;
  onUpdate?: (updated: MagicNote) => void;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={copy} className="p-1.5 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors">
      {copied ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400"><path d="M20 6 9 17l-5-5" /></svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
      )}
    </button>
  );
}

export default function NoteViewer({ note, onBack, onUpdate }: NoteViewerProps) {
  const [annotations, setAnnotations] = useState(note.annotations || '');
  const [savingAnnotations, setSavingAnnotations] = useState(false);
  const [reviewFlagged, setReviewFlagged] = useState(note.review_flagged);
  const annotationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (annotationTimer.current) clearTimeout(annotationTimer.current);
    };
  }, []);

  const keyPoints: string[] = Array.isArray(note.key_points) ? note.key_points : [];
  const definitions = Array.isArray(note.definitions) ? note.definitions : [];
  const formulas = Array.isArray(note.formulas) ? note.formulas : [];
  const connections = Array.isArray(note.connections) ? note.connections : [];

  const handleAnnotationChange = (val: string) => {
    setAnnotations(val);
    if (annotationTimer.current) clearTimeout(annotationTimer.current);
    annotationTimer.current = setTimeout(async () => {
      setSavingAnnotations(true);
      try {
        const updated = await api.updateNote(note.id, { annotations: val });
        onUpdate?.(updated);
      } catch { /* non-fatal */ }
      setSavingAnnotations(false);
    }, 800);
  };

  const toggleReview = async () => {
    const next = !reviewFlagged;
    setReviewFlagged(next);
    try {
      const updated = await api.updateNote(note.id, { review_flagged: next });
      onUpdate?.(updated);
    } catch {
      setReviewFlagged(!next);
    }
  };

  const handleExport = async () => {
    const url = api.exportNote(note.id);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/[^a-z0-9]/gi, '_')}.md`;
    a.click();
  };

  const date = new Date(note.generated_at).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-3 mb-8">
        <button onClick={onBack} className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors mt-0.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold tracking-widest text-sf-accent uppercase">Magic Note</span>
            {note.review_flagged && (
              <span className="text-[10px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">Due for review</span>
            )}
          </div>
          <h1 className="text-xl font-bold text-sf-text leading-tight mb-1">{note.title}</h1>
          <p className="text-[12px] text-sf-muted">
            {note.course_title && <span>{note.course_title}</span>}
            {note.topic_title && <span> · {note.topic_title}</span>}
            <span> · {date}</span>
          </p>
        </div>
        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleReview}
            title={reviewFlagged ? 'Remove review flag' : 'Flag for review'}
            className={`p-2 rounded-lg transition-colors ${reviewFlagged ? 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20' : 'text-sf-muted hover:text-amber-400 hover:bg-amber-500/10'}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill={reviewFlagged ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />
            </svg>
          </button>
          <button
            onClick={handleExport}
            title="Export as Markdown"
            className="p-2 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-sf-accent/[0.05] border border-sf-accent/10 rounded-2xl p-5 mb-6">
        <p className="sf-label mb-2 text-sf-accent">SUMMARY</p>
        <p className="text-[14px] text-sf-text/90 leading-relaxed">{note.summary}</p>
      </div>

      {/* Key Points */}
      {keyPoints.length > 0 && (
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-3">
            <p className="sf-label text-sf-muted">KEY POINTS</p>
            <CopyButton text={keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')} />
          </div>
          <ul className="space-y-2.5">
            {keyPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-3 text-[13px] text-sf-text/90 leading-relaxed">
                <span className="w-5 h-5 rounded-md bg-sf-accent/10 text-sf-accent flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5">{i + 1}</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Definitions */}
      {definitions.length > 0 && (
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5 mb-5">
          <p className="sf-label text-sf-muted mb-3">DEFINITIONS</p>
          <dl className="space-y-3">
            {definitions.map((def: any, i: number) => (
              <div key={i} className="border-l-2 border-sf-accent/30 pl-3">
                <dt className="text-[13px] font-semibold text-sf-text">{def.term}</dt>
                <dd className="text-[12px] text-sf-secondary mt-0.5 leading-relaxed">{def.definition}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Formulas */}
      {formulas.length > 0 && (
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5 mb-5">
          <p className="sf-label text-sf-muted mb-3">FORMULAS & EQUATIONS</p>
          <div className="space-y-3">
            {formulas.map((f: any, i: number) => (
              <div key={i} className="bg-sf-elevated rounded-xl p-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[12px] font-semibold text-sf-text">{f.name}</span>
                  <CopyButton text={f.formula} />
                </div>
                <code className="text-[13px] font-mono text-sf-teal block mb-1">{f.formula}</code>
                {f.description && <p className="text-[11px] text-sf-muted">{f.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cheat Sheet */}
      {note.cheat_sheet && (
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-3">
            <p className="sf-label text-sf-muted">CHEAT SHEET</p>
            <CopyButton text={note.cheat_sheet} />
          </div>
          <div className="prose prose-invert prose-sm max-w-none prose-p:text-sf-text/80 prose-strong:text-sf-text prose-code:text-sf-teal prose-li:text-sf-secondary prose-headings:text-sf-text prose-headings:text-sm">
            {/* Simple markdown rendering without external dep */}
            {note.cheat_sheet.split('\n').map((line, i) => {
              if (line.startsWith('## ')) return <h3 key={i} className="text-[13px] font-semibold text-sf-text mt-3 mb-1.5">{line.slice(3)}</h3>;
              if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="text-[13px] font-semibold text-sf-text mb-1">{line.slice(2, -2)}</p>;
              if (line.startsWith('- ')) return <p key={i} className="flex items-start gap-2 text-[13px] text-sf-secondary mb-1"><span className="text-sf-accent mt-1.5 flex-shrink-0">•</span>{line.slice(2)}</p>;
              if (line === '') return <div key={i} className="h-1" />;
              return <p key={i} className="text-[13px] text-sf-secondary mb-1 leading-relaxed">{line}</p>;
            })}
          </div>
        </div>
      )}

      {/* Related Concepts */}
      {connections.length > 0 && (
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5 mb-5">
          <p className="sf-label text-sf-muted mb-3">CONNECTED LESSONS</p>
          <div className="space-y-2">
            {connections.map((conn: any, i: number) => (
              <div key={i} className="flex items-center gap-2.5 text-[13px]">
                <span className="w-6 h-6 rounded-lg bg-sf-accent/10 flex items-center justify-center flex-shrink-0">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sf-accent"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>
                </span>
                <span className="text-sf-text font-medium">{conn.concept_title}</span>
                <span className="text-sf-muted text-[11px]">— {conn.relationship}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personal Annotations */}
      <div className="bg-sf-card border border-sf-border rounded-2xl p-5 mb-5">
        <div className="flex items-center justify-between mb-3">
          <p className="sf-label text-sf-muted">MY NOTES</p>
          {savingAnnotations && <span className="text-[10px] text-sf-muted animate-pulse">Saving…</span>}
        </div>
        <textarea
          value={annotations}
          onChange={(e) => handleAnnotationChange(e.target.value)}
          placeholder="Add your own notes, observations, or questions here…"
          rows={4}
          className="w-full bg-sf-elevated border border-sf-border rounded-xl px-3.5 py-3 text-[13px] text-sf-text placeholder:text-sf-muted/40 outline-none focus:border-sf-accent/40 resize-none transition-colors"
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 pb-8">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2.5 bg-sf-elevated border border-sf-border text-sf-secondary text-[13px] font-medium rounded-xl hover:border-sf-accent/20 hover:text-sf-accent transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
          Export Markdown
        </button>
      </div>
    </div>
  );
}
