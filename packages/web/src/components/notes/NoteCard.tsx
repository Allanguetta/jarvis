'use client';

import type { MagicNote } from '@jarvis/shared';

interface NoteCardProps {
  note: MagicNote;
  onClick?: () => void;
}

const courseColors = [
  { bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', dot: 'bg-indigo-400', text: 'text-indigo-400' },
  { bg: 'bg-teal-500/10', border: 'border-teal-500/20', dot: 'bg-teal-400', text: 'text-teal-400' },
  { bg: 'bg-amber-500/10', border: 'border-amber-500/20', dot: 'bg-amber-400', text: 'text-amber-400' },
  { bg: 'bg-rose-500/10', border: 'border-rose-500/20', dot: 'bg-rose-400', text: 'text-rose-400' },
  { bg: 'bg-violet-500/10', border: 'border-violet-500/20', dot: 'bg-violet-400', text: 'text-violet-400' },
  { bg: 'bg-sky-500/10', border: 'border-sky-500/20', dot: 'bg-sky-400', text: 'text-sky-400' },
];

function colorForCourse(courseId: string) {
  let hash = 0;
  for (let i = 0; i < courseId.length; i++) hash = courseId.charCodeAt(i) + ((hash << 5) - hash);
  return courseColors[Math.abs(hash) % courseColors.length];
}

export default function NoteCard({ note, onClick }: NoteCardProps) {
  const c = colorForCourse(note.course_id);
  const date = new Date(note.generated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const keyPoints: string[] = Array.isArray(note.key_points) ? note.key_points : [];
  const definitions = Array.isArray(note.definitions) ? note.definitions : [];
  const formulas = Array.isArray(note.formulas) ? note.formulas : [];

  return (
    <button
      onClick={onClick}
      className="w-full text-left group relative bg-sf-card border border-sf-border rounded-2xl p-5 hover:border-sf-accent/30 hover:shadow-lg hover:shadow-sf-accent/5 transition-all duration-200 animate-fade-in"
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-[14px] font-semibold text-sf-text leading-snug truncate group-hover:text-sf-accent transition-colors">
            {note.title}
          </h3>
          {note.topic_title && (
            <p className="text-[11px] text-sf-muted mt-0.5 truncate">{note.topic_title}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {note.review_flagged && (
            <span className="flex items-center gap-1 text-[10px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
              <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /></svg>
              Review
            </span>
          )}
          <span className="text-[11px] text-sf-muted">{date}</span>
        </div>
      </div>

      {/* Summary preview */}
      <p className="text-[13px] text-sf-secondary leading-relaxed line-clamp-2 mb-4">
        {note.summary}
      </p>

      {/* Key points preview */}
      {keyPoints.length > 0 && (
        <ul className="space-y-1.5 mb-4">
          {keyPoints.slice(0, 3).map((point, i) => (
            <li key={i} className="flex items-start gap-2 text-[12px] text-sf-secondary/80">
              <span className={`w-1.5 h-1.5 rounded-full ${c.dot} mt-1.5 flex-shrink-0`} />
              <span className="line-clamp-1">{point}</span>
            </li>
          ))}
          {keyPoints.length > 3 && (
            <li className="text-[11px] text-sf-muted pl-3.5">+{keyPoints.length - 3} more</li>
          )}
        </ul>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {note.course_title && (
            <span className={`text-[10px] font-medium ${c.text} ${c.bg} border ${c.border} px-2 py-0.5 rounded-full truncate max-w-[120px]`}>
              {note.course_title}
            </span>
          )}
          {definitions.length > 0 && (
            <span className="text-[10px] text-sf-muted bg-sf-elevated px-2 py-0.5 rounded-full">
              {definitions.length} term{definitions.length !== 1 ? 's' : ''}
            </span>
          )}
          {formulas.length > 0 && (
            <span className="text-[10px] text-sf-muted bg-sf-elevated px-2 py-0.5 rounded-full">
              {formulas.length} formula{formulas.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-muted group-hover:text-sf-accent transition-colors">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>

      {/* Annotation indicator */}
      {note.annotations && (
        <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-sf-accent" />
      )}
    </button>
  );
}
