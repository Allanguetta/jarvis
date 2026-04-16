'use client';

import { useEffect, useState } from 'react';
import type { MagicNote } from '@jarvis/shared';
import { api } from '@/lib/api';

interface NotePopupProps {
  conceptId: string;
  conceptTitle: string;
  onView: (note: MagicNote) => void;
  onDismiss: () => void;
}

export default function NotePopup({ conceptId, conceptTitle, onView, onDismiss }: NotePopupProps) {
  const [note, setNote] = useState<MagicNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      try {
        const generated = await api.generateNote(conceptId);
        if (!cancelled) {
          setNote(generated);
          setLoading(false);
          // Small delay before appearing for smoothness
          setTimeout(() => setVisible(true), 100);
        }
      } catch {
        if (!cancelled) {
          setLoading(false);
          onDismiss();
        }
      }
    };

    generate();
    return () => { cancelled = true; };
  }, [conceptId]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  const handleView = () => {
    setVisible(false);
    setTimeout(() => note && onView(note), 300);
  };

  if (loading) {
    return (
      <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
        <div className="bg-sf-card border border-sf-border rounded-2xl px-5 py-4 flex items-center gap-3 shadow-lg shadow-black/20 max-w-xs">
          <div className="w-8 h-8 rounded-xl bg-sf-accent/10 border border-sf-accent/20 flex items-center justify-center flex-shrink-0">
            <div className="w-4 h-4 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
          </div>
          <div>
            <p className="text-[13px] font-medium text-sf-text">Generating notes…</p>
            <p className="text-[11px] text-sf-muted mt-0.5">AI is summarising your lesson</p>
          </div>
        </div>
      </div>
    );
  }

  if (!note) return null;

  const keyPoints: string[] = Array.isArray(note.key_points) ? note.key_points : [];

  return (
    <div className={`fixed bottom-6 right-6 z-50 transition-all duration-300 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
      <div className="bg-sf-card border border-sf-accent/20 rounded-2xl shadow-xl shadow-black/30 max-w-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 pt-4 pb-3 border-b border-sf-border">
          <div className="w-8 h-8 rounded-xl bg-sf-accent/10 border border-sf-accent/20 flex items-center justify-center flex-shrink-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-accent">
              <path d="M14.5 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <line x1="10" y1="9" x2="8" y2="9" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold tracking-wider text-sf-accent uppercase">Magic Note Ready</p>
            <p className="text-[12px] text-sf-text font-medium truncate">{conceptTitle}</p>
          </div>
          <button onClick={handleDismiss} className="p-1.5 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Preview */}
        <div className="px-4 py-3">
          <p className="text-[12px] text-sf-secondary leading-relaxed line-clamp-2 mb-3">{note.summary}</p>
          {keyPoints.length > 0 && (
            <ul className="space-y-1">
              {keyPoints.slice(0, 2).map((point, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[11px] text-sf-muted">
                  <span className="text-sf-accent mt-0.5">•</span>
                  <span className="line-clamp-1">{point}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 px-4 pb-4">
          <button
            onClick={handleView}
            className="flex-1 py-2 bg-sf-accent text-white text-[12px] font-semibold rounded-xl hover:bg-sf-accent/90 transition-colors"
          >
            View Notes
          </button>
          <button
            onClick={handleDismiss}
            className="px-4 py-2 bg-sf-elevated border border-sf-border text-sf-secondary text-[12px] font-medium rounded-xl hover:border-sf-accent/20 transition-colors"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
