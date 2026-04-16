'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { CanvasData, CanvasNodeData } from '@jarvis/shared';

interface CanvasState {
  activeCanvas: CanvasData | null;
  canvasPanelOpen: boolean;
  sessionCanvases: CanvasData[];

  setCanvas: (canvas: CanvasData) => void;
  closeCanvas: () => void;
  toggleCanvas: () => void;
  updateNodePosition: (canvasId: string, nodeId: string, x: number, y: number) => void;
  addNodeToCanvas: (canvasId: string, node: CanvasNodeData) => Promise<void>;
  loadCanvasesForSession: (sessionId: string) => Promise<void>;
  clearCanvas: () => void;
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  activeCanvas: null,
  canvasPanelOpen: false,
  sessionCanvases: [],

  setCanvas: (canvas) => set({ activeCanvas: canvas, canvasPanelOpen: true }),

  closeCanvas: () => set({ canvasPanelOpen: false }),

  toggleCanvas: () => set((s) => ({ canvasPanelOpen: !s.canvasPanelOpen })),

  updateNodePosition: (canvasId, nodeId, x, y) => {
    // Optimistic local update
    set((s) => {
      if (!s.activeCanvas || s.activeCanvas.id !== canvasId) return s;
      return {
        activeCanvas: {
          ...s.activeCanvas,
          nodes: s.activeCanvas.nodes.map((n) =>
            n.id === nodeId ? { ...n, data: { ...n.data, positionX: x, positionY: y } } : n,
          ),
        },
      };
    });
    // Persist to API
    api.updateNodePosition(canvasId, nodeId, x, y).catch(() => {});
  },

  addNodeToCanvas: async (canvasId, node) => {
    const result = await api.addNode(canvasId, node);
    set((s) => {
      if (!s.activeCanvas || s.activeCanvas.id !== canvasId) return s;
      return {
        activeCanvas: {
          ...s.activeCanvas,
          nodes: [...s.activeCanvas.nodes, result.node],
        },
      };
    });
  },

  loadCanvasesForSession: async (sessionId) => {
    try {
      const result = await api.getSessionCanvases(sessionId);
      set({ sessionCanvases: result.canvases });
    } catch {
      set({ sessionCanvases: [] });
    }
  },

  clearCanvas: () => set({ activeCanvas: null, canvasPanelOpen: false, sessionCanvases: [] }),
}));
