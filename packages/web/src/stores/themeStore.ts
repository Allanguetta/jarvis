'use client';

import { create } from 'zustand';

type Theme = 'light' | 'warm' | 'dark';

const themeOrder: Theme[] = ['light', 'warm', 'dark'];

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: (typeof window !== 'undefined' && localStorage.getItem('sf-theme') as Theme) || 'light',

  setTheme: (theme) => {
    localStorage.setItem('sf-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    set({ theme });
  },

  toggleTheme: () => {
    const current = get().theme;
    const idx = themeOrder.indexOf(current);
    const next = themeOrder[(idx + 1) % themeOrder.length];
    get().setTheme(next);
  },
}));
