'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';

export interface AttentionSettings {
  session_limit_minutes: number;
  break_duration_minutes: number;
  daily_limit_minutes: number;
  break_reminder_enabled: boolean;
  daily_done_screen_enabled: boolean;
}

interface AttentionState {
  // Settings
  settings: AttentionSettings | null;
  settingsLoaded: boolean;

  // Session tracking
  activeMinutesToday: number;
  sessionMinutes: number;

  // Overlay states
  showBreakOverlay: boolean;
  showDailyDone: boolean;
  breakDismissedAt: number | null; // timestamp to prevent re-triggering immediately

  // Heartbeat interval
  _intervalId: ReturnType<typeof setInterval> | null;

  // Actions
  loadSettings: () => Promise<void>;
  updateSettings: (data: Partial<AttentionSettings>) => Promise<void>;
  startHeartbeat: () => void;
  stopHeartbeat: () => void;
  dismissBreak: () => void;
  recordBreakTaken: () => Promise<void>;
}

export const useAttentionStore = create<AttentionState>((set, get) => ({
  settings: null,
  settingsLoaded: false,
  activeMinutesToday: 0,
  sessionMinutes: 0,
  showBreakOverlay: false,
  showDailyDone: false,
  breakDismissedAt: null,
  _intervalId: null,

  loadSettings: async () => {
    try {
      const settings = await api.getAttentionSettings();
      set({
        settings: {
          session_limit_minutes: settings.session_limit_minutes,
          break_duration_minutes: settings.break_duration_minutes,
          daily_limit_minutes: settings.daily_limit_minutes,
          break_reminder_enabled: settings.break_reminder_enabled,
          daily_done_screen_enabled: settings.daily_done_screen_enabled,
        },
        settingsLoaded: true,
      });
    } catch {
      set({ settingsLoaded: true });
    }
  },

  updateSettings: async (data) => {
    try {
      const updated = await api.updateAttentionSettings(data);
      set({
        settings: {
          session_limit_minutes: updated.session_limit_minutes,
          break_duration_minutes: updated.break_duration_minutes,
          daily_limit_minutes: updated.daily_limit_minutes,
          break_reminder_enabled: updated.break_reminder_enabled,
          daily_done_screen_enabled: updated.daily_done_screen_enabled,
        },
      });
    } catch { /* */ }
  },

  startHeartbeat: () => {
    const state = get();
    if (state._intervalId) return; // Already running

    // Send initial heartbeat
    const sendHeartbeat = async () => {
      try {
        const result = await api.attentionHeartbeat();
        const { breakDismissedAt } = get();

        // Only show break overlay if not recently dismissed (within 2 minutes)
        const recentlyDismissed = breakDismissedAt && (Date.now() - breakDismissedAt) < 2 * 60 * 1000;

        set({
          activeMinutesToday: result.activeMinutesToday,
          sessionMinutes: result.sessionMinutes,
          showBreakOverlay: result.shouldBreak && !recentlyDismissed,
          showDailyDone: result.shouldStop,
        });
      } catch { /* non-fatal */ }
    };

    sendHeartbeat();
    const id = setInterval(sendHeartbeat, 60_000);
    set({ _intervalId: id });
  },

  stopHeartbeat: () => {
    const { _intervalId } = get();
    if (_intervalId) {
      clearInterval(_intervalId);
      set({ _intervalId: null });
    }
  },

  dismissBreak: () => {
    set({ showBreakOverlay: false, breakDismissedAt: Date.now() });
  },

  recordBreakTaken: async () => {
    try {
      await api.attentionBreakTaken();
    } catch { /* */ }
    set({ showBreakOverlay: false, breakDismissedAt: Date.now() });
  },
}));
