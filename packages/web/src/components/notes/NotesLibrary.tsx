'use client';

import { useState, useMemo } from 'react';
import type { MagicNote } from '@jarvis/shared';
import NoteCard from './NoteCard';

interface NotesLibraryProps {
  notes: MagicNote[];
  onSelectNote: (note: MagicNote) => void;
  onSearch: (q: string) => void;
  searchResults: MagicNote[] | null;
  searching: boolean;
}

export default function NotesLibrary({ notes, onSelectNote, onSearch, searchResults, searching }: NotesLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [filterReview, setFilterReview] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'course'>('date');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const courses = useMemo(() => {
    const seen = new Map<string, string>();
    for (const n of notes) {
      if (n.course_id && n.course_title) seen.set(n.course_id, n.course_title);
    }
    return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
  }, [notes]);

  const displayed = useMemo(() => {
    if (searchQuery.trim().length >= 2 && searchResults !== null) return searchResults;

    let filtered = notes;
    if (filterCourse !== 'all') filtered = filtered.filter(n => n.course_id === filterCourse);
    if (filterReview) filtered = filtered.filter(n => n.review_flagged);

    if (sortBy === 'course') {
      filtered = [...filtered].sort((a, b) => (a.course_title || '').localeCompare(b.course_title || ''));
    }

    return filtered;
  }, [notes, searchQuery, searchResults, filterCourse, filterReview, sortBy]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length >= 2) onSearch(val.trim());
  };

  const reviewCount = notes.filter(n => n.review_flagged).length;

  return (
    <div>
      {/* Search + controls */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="relative">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sf-muted pointer-events-none">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          {searching && (
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
          )}
          <input
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search notes, summaries, terms…"
            className="w-full bg-sf-card border border-sf-border rounded-xl pl-10 pr-10 py-2.5 text-[13px] text-sf-text placeholder:text-sf-muted/50 outline-none focus:border-sf-accent/40 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Course filter */}
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="bg-sf-card border border-sf-border rounded-xl px-3 py-1.5 text-[12px] text-sf-secondary outline-none cursor-pointer hover:border-sf-accent/30 transition-colors"
          >
            <option value="all">All courses</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>

          {/* Review filter */}
          {reviewCount > 0 && (
            <button
              onClick={() => setFilterReview(!filterReview)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-colors ${
                filterReview
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-sf-card border-sf-border text-sf-muted hover:border-amber-500/30 hover:text-amber-400'
              }`}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill={filterReview ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />
              </svg>
              Review ({reviewCount})
            </button>
          )}

          <div className="flex-1" />

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-sf-card border border-sf-border rounded-xl px-3 py-1.5 text-[12px] text-sf-secondary outline-none cursor-pointer hover:border-sf-accent/30 transition-colors"
          >
            <option value="date">Newest first</option>
            <option value="course">By course</option>
          </select>

          {/* View toggle */}
          <div className="flex items-center bg-sf-card border border-sf-border rounded-xl overflow-hidden">
            <button
              onClick={() => setView('grid')}
              className={`p-2 transition-colors ${view === 'grid' ? 'bg-sf-accent/10 text-sf-accent' : 'text-sf-muted hover:text-sf-text'}`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
              </svg>
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-2 transition-colors ${view === 'list' ? 'bg-sf-accent/10 text-sf-accent' : 'text-sf-muted hover:text-sf-text'}`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Results count */}
      <p className="text-[11px] text-sf-muted mb-4">
        {displayed.length} note{displayed.length !== 1 ? 's' : ''}
        {searchQuery.trim().length >= 2 ? ` for "${searchQuery}"` : ''}
      </p>

      {/* Empty state */}
      {displayed.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-sf-elevated border border-sf-border flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-muted">
              <path d="M14.5 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <p className="text-[14px] font-medium text-sf-text mb-1">
            {searchQuery ? 'No matching notes' : 'No notes yet'}
          </p>
          <p className="text-[12px] text-sf-muted">
            {searchQuery ? 'Try a different search term' : 'Complete lessons to auto-generate Magic Notes'}
          </p>
        </div>
      )}

      {/* Notes grid/list */}
      <div className={view === 'grid'
        ? 'grid grid-cols-1 sm:grid-cols-2 gap-4'
        : 'flex flex-col gap-3'
      }>
        {displayed.map((note) => (
          <NoteCard key={note.id} note={note} onClick={() => onSelectNote(note)} />
        ))}
      </div>
    </div>
  );
}
