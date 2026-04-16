'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { KGEntity, KGRelationship, KGEntityType } from '@jarvis/shared';

interface KGFilters {
  entityTypes: KGEntityType[];
  minMentions: number;
  searchQuery: string;
}

interface KnowledgeGraphState {
  entities: KGEntity[];
  relationships: KGRelationship[];
  selectedEntity: KGEntity | null;
  loading: boolean;
  filters: KGFilters;
  stats: { total_entities: number; total_relationships: number; by_type: Record<string, number> } | null;

  fetchGraph: () => Promise<void>;
  fetchStats: () => Promise<void>;
  searchEntities: (query: string) => Promise<void>;
  selectEntity: (entity: KGEntity | null) => void;
  deleteEntity: (id: string) => Promise<void>;
  deleteRelationship: (id: string) => Promise<void>;
  updateEntity: (id: string, data: { name?: string; description?: string; entity_type?: KGEntityType }) => Promise<void>;
  setFilters: (filters: Partial<KGFilters>) => void;
}

export const useKnowledgeGraphStore = create<KnowledgeGraphState>((set, get) => ({
  entities: [],
  relationships: [],
  selectedEntity: null,
  loading: false,
  stats: null,
  filters: {
    entityTypes: [],
    minMentions: 0,
    searchQuery: '',
  },

  fetchGraph: async () => {
    set({ loading: true });
    try {
      const graph = await api.getKnowledgeGraph(200);
      set({ entities: graph.entities, relationships: graph.relationships });
    } catch {
      // non-fatal
    } finally {
      set({ loading: false });
    }
  },

  fetchStats: async () => {
    try {
      const stats = await api.getKGStats();
      set({ stats });
    } catch {
      // non-fatal
    }
  },

  searchEntities: async (query: string) => {
    if (!query.trim()) {
      return get().fetchGraph();
    }
    set({ loading: true });
    try {
      const result = await api.searchKnowledgeGraph(query);
      set({ entities: result.entities });
    } catch {
      // non-fatal
    } finally {
      set({ loading: false });
    }
  },

  selectEntity: (entity) => set({ selectedEntity: entity }),

  deleteEntity: async (id: string) => {
    try {
      await api.deleteKGEntity(id);
      set((s) => ({
        entities: s.entities.filter((e) => e.id !== id),
        relationships: s.relationships.filter((r) => r.source_entity_id !== id && r.target_entity_id !== id),
        selectedEntity: s.selectedEntity?.id === id ? null : s.selectedEntity,
      }));
    } catch {
      // non-fatal
    }
  },

  deleteRelationship: async (id: string) => {
    try {
      await api.deleteKGRelationship(id);
      set((s) => ({
        relationships: s.relationships.filter((r) => r.id !== id),
      }));
    } catch {
      // non-fatal
    }
  },

  updateEntity: async (id, data) => {
    try {
      const result = await api.updateKGEntity(id, data);
      set((s) => ({
        entities: s.entities.map((e) => (e.id === id ? result.entity : e)),
        selectedEntity: s.selectedEntity?.id === id ? result.entity : s.selectedEntity,
      }));
    } catch {
      // non-fatal
    }
  },

  setFilters: (filters) =>
    set((s) => ({ filters: { ...s.filters, ...filters } })),
}));
