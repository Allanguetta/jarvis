import { create } from 'zustand';
import { api } from '@/lib/api';

interface NotesStore {
  notes: any[];
  loading: boolean;
  fetchNotes: (courseId?: string) => Promise<void>;
  searchNotes: (q: string) => Promise<void>;
}

export const useNotesStore = create<NotesStore>((set) => ({
  notes: [],
  loading: false,

  fetchNotes: async (courseId?: string) => {
    set({ loading: true });
    try {
      const notes = await api.getNotes(courseId);
      set({ notes, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  searchNotes: async (q: string) => {
    set({ loading: true });
    try {
      const notes = await api.getNotes();
      const filtered = notes.filter((n: any) =>
        JSON.stringify(n).toLowerCase().includes(q.toLowerCase())
      );
      set({ notes: filtered, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },
}));
