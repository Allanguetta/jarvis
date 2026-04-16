'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNewChat?: () => void;
  onToggleVoice?: () => void;
  onToggleWakeWord?: () => void;
}

interface Command {
  id: string;
  label: string;
  shortcut?: string;
  action: () => void;
}

export function CommandPalette({ isOpen, onClose, onNewChat, onToggleVoice, onToggleWakeWord }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = [
    { id: 'new-chat', label: 'New Chat', shortcut: '', action: () => { onNewChat?.(); onClose(); } },
    { id: 'chat', label: 'Open Chat', shortcut: 'Ctrl+/', action: () => { router.push('/chat'); onClose(); } },
    { id: 'dashboard', label: 'Open Dashboard', action: () => { router.push('/dashboard'); onClose(); } },
    { id: 'goals', label: 'Open Goals', action: () => { router.push('/goals'); onClose(); } },
    { id: 'voice', label: 'Toggle Voice Mode', action: () => { onToggleVoice?.(); onClose(); } },
    { id: 'wake-word', label: 'Toggle Wake Word ("Hey JARVIS")', action: () => { onToggleWakeWord?.(); onClose(); } },
  ];

  const filtered = query
    ? commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands;

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }, [filtered, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative w-[500px] bg-jarvis-surface border border-jarvis-border rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-jarvis-border">
          <svg className="w-5 h-5 text-jarvis-muted shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command..."
            className="flex-1 bg-transparent outline-none text-jarvis-text placeholder-jarvis-muted text-sm"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-jarvis-bg text-jarvis-muted border border-jarvis-border text-[10px]">
            ESC
          </kbd>
        </div>

        {/* Command list */}
        <div className="max-h-64 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-jarvis-muted">No commands found</div>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                onClick={cmd.action}
                onMouseEnter={() => setSelectedIndex(i)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                  i === selectedIndex
                    ? 'bg-jarvis-accent/10 text-jarvis-accent'
                    : 'text-jarvis-text hover:bg-jarvis-glass'
                }`}
              >
                <span>{cmd.label}</span>
                {cmd.shortcut && (
                  <kbd className="px-1.5 py-0.5 rounded bg-jarvis-bg text-jarvis-muted border border-jarvis-border text-[10px]">
                    {cmd.shortcut}
                  </kbd>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
