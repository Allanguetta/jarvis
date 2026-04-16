import { create } from 'zustand';
import { api } from '@/lib/api';

interface ProgressStore {
  stats: any | null;
  profile: any | null;
  loading: boolean;
  fetchStats: () => Promise<void>;
  fetchProfile: () => Promise<void>;
}

export const useProgressStore = create<ProgressStore>((set) => ({
  stats: null,
  profile: null,
  loading: false,

  fetchStats: async () => {
    set({ loading: true });
    try {
      const stats = await api.getStats();
      set({ stats, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  fetchProfile: async () => {
    set({ loading: true });
    try {
      const profile = await api.getProfile();
      set({ profile, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },
}));
