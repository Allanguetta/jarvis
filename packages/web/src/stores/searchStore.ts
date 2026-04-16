'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { SearchResult } from '@jarvis/shared';

interface SearchState {
  results: SearchResult[];
  searching: boolean;
  error: string | null;

  search: (query: string, sources?: ('web' | 'memory' | 'document')[]) => Promise<void>;
  clear: () => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  results: [],
  searching: false,
  error: null,

  search: async (query, sources) => {
    set({ searching: true, error: null });
    try {
      const { results } = await api.search(query, sources);
      set({ results, searching: false });
    } catch (err) {
      set({ error: String(err), searching: false });
    }
  },

  clear: () => set({ results: [], error: null }),
}));
