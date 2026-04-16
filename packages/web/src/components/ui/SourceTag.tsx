'use client';

import { clsx } from 'clsx';

interface SourceTagProps {
  type: 'web' | 'ai';
}

export function SourceTag({ type }: SourceTagProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
        type === 'web'
          ? 'bg-jarvis-accent/20 text-jarvis-accent'
          : 'bg-purple-500/20 text-purple-400'
      )}
    >
      {type === 'web' ? 'Web' : 'AI'}
    </span>
  );
}
