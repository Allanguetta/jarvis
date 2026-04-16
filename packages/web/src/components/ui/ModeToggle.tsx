'use client';

import { clsx } from 'clsx';

export type InputMode = 'text' | 'voice' | 'hybrid';

interface ModeToggleProps {
  mode: InputMode;
  onChange: (mode: InputMode) => void;
}

const MODES: { value: InputMode; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'voice', label: 'Voice' },
  { value: 'hybrid', label: 'Hybrid' },
];

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="flex items-center gap-1 p-1 rounded-lg glass">
      {MODES.map((m) => (
        <button
          key={m.value}
          onClick={() => onChange(m.value)}
          className={clsx(
            'px-3 py-1 rounded-md text-xs transition-colors',
            mode === m.value
              ? 'bg-jarvis-accent text-white'
              : 'text-jarvis-muted hover:text-jarvis-text'
          )}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
