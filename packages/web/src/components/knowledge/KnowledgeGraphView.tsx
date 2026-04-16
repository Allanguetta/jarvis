'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import KGNode from './KGNode';
import { computeKGLayout } from '@/lib/kgLayout';
import { useKnowledgeGraphStore } from '@/stores/knowledgeGraphStore';
import type { KGEntityType } from '@jarvis/shared';

const nodeTypes = { kgNode: KGNode as any }; // eslint-disable-line @typescript-eslint/no-explicit-any

export default function KnowledgeGraphView() {
  const allEntities = useKnowledgeGraphStore((s) => s.entities);
  const allRelationships = useKnowledgeGraphStore((s) => s.relationships);
  const filters = useKnowledgeGraphStore((s) => s.filters);
  const selectEntity = useKnowledgeGraphStore((s) => s.selectEntity);
  const loading = useKnowledgeGraphStore((s) => s.loading);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [layoutReady, setLayoutReady] = useState(false);

  // Apply filters
  const filteredEntities = useMemo(() => allEntities.filter((e) => {
    if (filters.entityTypes.length > 0 && !filters.entityTypes.includes(e.entity_type)) return false;
    if (e.mention_count < filters.minMentions) return false;
    return true;
  }), [allEntities, filters]);

  const filteredRelationships = useMemo(() => {
    const filteredEntityIds = new Set(filteredEntities.map((e) => e.id));
    return allRelationships.filter(
      (r) => filteredEntityIds.has(r.source_entity_id) && filteredEntityIds.has(r.target_entity_id),
    );
  }, [allRelationships, filteredEntities]);

  useEffect(() => {
    if (filteredEntities.length === 0) {
      setNodes([]);
      setEdges([]);
      setLayoutReady(true);
      return;
    }

    setLayoutReady(false);
    computeKGLayout(filteredEntities, filteredRelationships).then(({ nodes: n, edges: e }) => {
      setNodes(n);
      setEdges(e);
      setLayoutReady(true);
    });
  }, [filteredEntities, filteredRelationships]);

  const onNodeClick = useCallback((_: any, node: any) => {
    const entity = allEntities.find((e) => e.id === node.id);
    if (entity) selectEntity(entity);
  }, [allEntities, selectEntity]);

  if (loading && allEntities.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (allEntities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-8">
        <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mb-4">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-purple-400">
            <circle cx="12" cy="12" r="3" />
            <circle cx="5" cy="6" r="2" />
            <circle cx="19" cy="6" r="2" />
            <circle cx="5" cy="18" r="2" />
            <circle cx="19" cy="18" r="2" />
            <path d="M9.5 10.5 6.5 7.5M14.5 10.5l3-3M9.5 13.5l-3 3M14.5 13.5l3 3" />
          </svg>
        </div>
        <h3 className="text-jarvis-text font-semibold mb-2">Your Knowledge Graph is Empty</h3>
        <p className="text-sm text-jarvis-muted max-w-sm">
          Chat with JARVIS to start building your knowledge graph. Entities and relationships will be extracted automatically from your conversations.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-full" style={{ opacity: layoutReady ? 1 : 0.3, transition: 'opacity 0.3s' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.1}
        maxZoom={3}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1e1b4b" gap={20} size={1} />
        <Controls className="!bg-jarvis-surface !border-jarvis-border !shadow-xl [&>button]:!bg-jarvis-surface [&>button]:!border-jarvis-border [&>button]:!text-jarvis-text [&>button:hover]:!bg-jarvis-glass" />
        <MiniMap
          className="!bg-jarvis-surface !border-jarvis-border"
          nodeColor={(node) => {
            const type = (node.data as any)?.entity_type as KGEntityType;
            const colors: Record<string, string> = {
              person: '#3b82f6', technology: '#10b981', concept: '#8b5cf6',
              place: '#f59e0b', organization: '#06b6d4', project: '#ec4899',
              event: '#f97316', other: '#71717a',
            };
            return colors[type] || '#71717a';
          }}
          maskColor="rgba(0,0,0,0.5)"
        />
      </ReactFlow>
    </div>
  );
}
