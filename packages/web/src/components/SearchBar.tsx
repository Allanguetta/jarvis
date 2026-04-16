'use client';

import { useRef, useEffect, KeyboardEvent } from 'react';
import VoiceInput from './VoiceInput';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}

export default function SearchBar({ value, onChange, onSubmit, disabled, placeholder = 'Ask anything...', autoFocus }: SearchBarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  }, [value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !disabled) onSubmit(value.trim());
    }
  };

  const handleVoiceResult = (transcript: string) => {
    onChange(transcript);
    if (transcript.trim()) onSubmit(transcript.trim());
  };

  return (
    <div className="relative group">
      <div className="relative flex items-end gap-2 p-3 rounded-2xl bg-sf-surface border border-sf-border shadow-sm focus-within:border-sf-accent/40 focus-within:shadow-md focus-within:shadow-sf-accent/5 transition-all duration-300">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          rows={1}
          className="flex-1 bg-transparent text-sf-text placeholder-sf-muted/50 resize-none outline-none text-[14px] leading-relaxed max-h-[200px]"
        />
        <VoiceInput onResult={handleVoiceResult} disabled={disabled} />
        <button
          onClick={() => value.trim() && !disabled && onSubmit(value.trim())}
          disabled={!value.trim() || disabled}
          className="p-2 rounded-xl bg-sf-accent text-white hover:bg-sf-accent/90 disabled:bg-sf-border disabled:text-sf-muted disabled:cursor-not-allowed transition-all shrink-0"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2 11 13" /><path d="M22 2 15 22 11 13 2 9 22 2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
