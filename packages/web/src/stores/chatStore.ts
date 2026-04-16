'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { SearchResult } from '@jarvis/shared';
import { useCanvasStore } from './canvasStore';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: SearchResult[];
  canvasId?: string;
}

interface ChatState {
  messages: ChatMessage[];
  streaming: boolean;
  streamingContent: string;
  currentSessionId: string | null;
  error: string | null;

  sendMessage: (message: string, sessionId?: string) => Promise<{
    newSessionId?: string;
    title?: string;
  }>;
  loadSession: (sessionId: string) => Promise<void>;
  clearChat: () => void;
  setMessages: (messages: ChatMessage[]) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  streaming: false,
  streamingContent: '',
  currentSessionId: null,
  error: null,

  sendMessage: async (message, sessionId) => {
    const history = get().messages.map((m) => ({ role: m.role, content: m.content }));
    const sid = sessionId || get().currentSessionId || undefined;

    set((s) => ({
      messages: [...s.messages, { role: 'user' as const, content: message }],
      streaming: true,
      streamingContent: '',
      error: null,
    }));

    let newSessionId: string | undefined;
    let title: string | undefined;

    try {
      const response = await api.chatStream(message, sid, history);
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let fullContent = '';
      let sources: SearchResult[] | undefined;
      let canvasId: string | undefined;
      let lineBuffer = ''; // buffer for incomplete SSE lines across chunks

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const rawLines = (lineBuffer + chunk).split('\n');
        lineBuffer = rawLines.pop() ?? ''; // last element may be incomplete
        const lines = rawLines;

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));
            switch (event.type) {
              case 'delta':
                fullContent += event.data;
                set({ streamingContent: fullContent });
                break;
              case 'sources':
                sources = event.data;
                break;
              case 'session':
                newSessionId = event.data.id;
                set({ currentSessionId: event.data.id });
                break;
              case 'title':
                title = event.data;
                break;
              case 'canvas':
                canvasId = event.data.id;
                useCanvasStore.getState().setCanvas(event.data);
                break;
            }
          } catch { /* skip parse errors */ }
        }
      }

      // Strip any residual canvas blocks from displayed content
      const cleanContent = fullContent.replace(/\s*```canvas\s*\n[\s\S]*?\n```\s*/g, '').trim();

      set((s) => ({
        messages: [...s.messages, { role: 'assistant' as const, content: cleanContent, sources, canvasId }],
        streaming: false,
        streamingContent: '',
      }));
    } catch (err) {
      set({ error: String(err), streaming: false, streamingContent: '' });
    }

    return { newSessionId, title };
  },

  loadSession: async (sessionId) => {
    try {
      const session = await api.getSession(sessionId);
      const messages: ChatMessage[] = session.messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
          sources: m.sources || undefined,
        }));
      set({ messages, currentSessionId: sessionId, error: null });
      // Load canvases for this session
      useCanvasStore.getState().loadCanvasesForSession(sessionId);
    } catch (err) {
      set({ error: String(err) });
    }
  },

  clearChat: () =>
    set({ messages: [], streamingContent: '', currentSessionId: null, error: null }),

  setMessages: (messages) => set({ messages }),
}));
