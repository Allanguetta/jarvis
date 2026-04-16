'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { api } from '@/lib/api';
import type { KGEntity } from '@jarvis/shared';

interface KGSearchBarProps {
  onSelectEntity: (entity: KGEntity) => void;
}

export default function KGSearchBar({ onSelectEntity }: KGSearchBarProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<KGEntity[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const handleChange = useCallback((value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      try {
        const result = await api.searchKnowledgeGraph(value);
        setSuggestions(result.entities.slice(0, 6));
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 300);
  }, []);

  const handleSelect = (entity: KGEntity) => {
    setQuery(entity.name);
    setShowSuggestions(false);
    onSelectEntity(entity);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.parentElement?.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative">
      <div className="flex items-center gap-2 bg-jarvis-glass rounded-lg border border-jarvis-border px-3 py-2">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-jarvis-muted flex-shrink-0">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search entities..."
          className="bg-transparent text-sm text-jarvis-text placeholder:text-jarvis-muted outline-none flex-1"
        />
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full mt-1 left-0 right-0 bg-jarvis-surface border border-jarvis-border rounded-lg shadow-xl z-50 overflow-hidden">
          {suggestions.map((entity) => (
            <button
              key={entity.id}
              onClick={() => handleSelect(entity)}
              className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-jarvis-glass transition-colors"
            >
              <span className="text-xs px-1.5 py-0.5 rounded bg-jarvis-glass text-jarvis-muted capitalize">
                {entity.entity_type}
              </span>
              <span className="text-sm text-jarvis-text truncate">{entity.name}</span>
              <span className="text-xs text-jarvis-muted ml-auto">x{entity.mention_count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
