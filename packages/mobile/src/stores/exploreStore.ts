import { create } from 'zustand';
import { api } from '@/lib/api';

interface ExploreStore {
  courses: any[];
  total: number;
  loading: boolean;
  query: string;
  level: string;
  page: number;
  search: (params: { q?: string; level?: string }) => Promise<void>;
  loadMore: () => Promise<void>;
}

export const useExploreStore = create<ExploreStore>((set, get) => ({
  courses: [],
  total: 0,
  loading: false,
  query: '',
  level: '',
  page: 1,

  search: async (params) => {
    const query = params.q ?? '';
    const level = params.level ?? '';
    set({ loading: true, query, level, page: 1 });
    try {
      const result = await api.exploreCourses({ q: query || undefined, level: level || undefined, page: 1 });
      set({ courses: result.courses, total: result.total, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  loadMore: async () => {
    const { query, level, page, courses, loading } = get();
    if (loading) return;
    const nextPage = page + 1;
    set({ loading: true });
    try {
      const result = await api.exploreCourses({
        q: query || undefined,
        level: level || undefined,
        page: nextPage,
      });
      set({
        courses: [...courses, ...result.courses],
        total: result.total,
        page: nextPage,
        loading: false,
      });
    } catch (e) {
      set({ loading: false });
    }
  },
}));
