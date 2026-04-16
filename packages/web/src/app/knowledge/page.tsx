'use client';

import { useEffect, useCallback } from 'react';
import { useAuthInit } from '@/hooks/useAuthInit';
import { useKnowledgeGraphStore } from '@/stores/knowledgeGraphStore';
import KnowledgeGraphView from '@/components/knowledge/KnowledgeGraphView';
import EntityDetailPanel from '@/components/knowledge/EntityDetailPanel';
import KGSearchBar from '@/components/knowledge/KGSearchBar';
import KGFilterPanel from '@/components/knowledge/KGFilterPanel';
import KGStats from '@/components/knowledge/KGStats';
import type { KGEntity } from '@jarvis/shared';

export default function KnowledgePage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const fetchGraph = useKnowledgeGraphStore((s) => s.fetchGraph);
  const fetchStats = useKnowledgeGraphStore((s) => s.fetchStats);
  const selectEntity = useKnowledgeGraphStore((s) => s.selectEntity);
  const selectedEntity = useKnowledgeGraphStore((s) => s.selectedEntity);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      fetchGraph();
      fetchStats();
    }
  }, [isLoaded, isSignedIn]);

  const handleSearchSelect = useCallback((entity: KGEntity) => {
    selectEntity(entity);
  }, [selectEntity]);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left sidebar: filters + stats */}
      <div className="w-52 flex-shrink-0 border-r border-jarvis-border bg-jarvis-surface/50 p-4 space-y-6 overflow-y-auto hidden lg:block">
        <KGFilterPanel />
        <KGStats />
      </div>

      {/* Main graph area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header bar */}
        <div className="flex items-center gap-4 px-4 py-3 border-b border-jarvis-border bg-jarvis-surface/30">
          <h1 className="text-lg font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent whitespace-nowrap">
            Knowledge Graph
          </h1>
          <div className="flex-1 max-w-md">
            <KGSearchBar onSelectEntity={handleSearchSelect} />
          </div>
        </div>

        {/* Graph */}
        <div className="flex-1">
          <KnowledgeGraphView />
        </div>
      </div>

      {/* Entity detail drawer */}
      {selectedEntity && <EntityDetailPanel />}
    </div>
  );
}
