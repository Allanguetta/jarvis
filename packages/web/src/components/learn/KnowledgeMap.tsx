'use client';

import { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Node,
  Edge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  Handle,
  Position,
  NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { KnowledgeMapNode, KnowledgeMap } from '@/stores/adaptiveStore';

// ── Colour system ──────────────────────────────────────────────────────────

const STATUS_COLORS: Record<KnowledgeMapNode['status'], { bg: string; border: string; text: string; dot: string }> = {
  not_started: { bg: '#1a1a2e',   border: '#374151', text: '#6b7280', dot: '#374151' },
  learning:    { bg: '#1e1b4b',   border: '#6d28d9', text: '#c4b5fd', dot: '#7c3aed' },
  developing:  { bg: '#1c2e4a',   border: '#2563eb', text: '#93c5fd', dot: '#3b82f6' },
  mastered:    { bg: '#052e16',   border: '#16a34a', text: '#86efac', dot: '#22c55e' },
  forgotten:   { bg: '#2d1b1b',   border: '#b45309', text: '#fcd34d', dot: '#f59e0b' },
};

const MASTERY_LABEL: Record<KnowledgeMapNode['status'], string> = {
  not_started: 'Not started',
  learning:    'Learning',
  developing:  'Developing',
  mastered:    'Mastered',
  forgotten:   'Needs review',
};

// ── Custom node ────────────────────────────────────────────────────────────

function ConceptNode({ data }: NodeProps) {
  const node    = data as unknown as KnowledgeMapNode & { selected?: boolean };
  const colors  = STATUS_COLORS[node.status];
  const pct     = Math.round(node.mastery * 100);

  return (
    <div
      style={{
        background: colors.bg,
        border: `1.5px solid ${colors.border}`,
        borderRadius: 10,
        padding: '10px 14px',
        minWidth: 160,
        maxWidth: 200,
        cursor: 'pointer',
        boxShadow: node.isLeech ? `0 0 0 2px #ef4444` : undefined,
      }}
    >
      <Handle type="target" position={Position.Top}    style={{ background: colors.border }} />
      <Handle type="source" position={Position.Bottom} style={{ background: colors.border }} />

      {/* Title */}
      <div style={{ fontSize: 12, fontWeight: 600, color: colors.text, marginBottom: 6, lineHeight: 1.3 }}>
        {node.title}
        {node.isLeech && (
          <span style={{ marginLeft: 4, color: '#ef4444', fontSize: 11 }} title="Leech concept">⚠</span>
        )}
      </div>

      {/* Topic label */}
      <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 8 }}>{node.topicTitle}</div>

      {/* Mastery bar */}
      <div style={{ height: 4, background: '#1f2937', borderRadius: 2, overflow: 'hidden', marginBottom: 6 }}>
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: colors.dot,
            borderRadius: 2,
            transition: 'width 0.3s',
          }}
        />
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10, color: colors.dot, fontWeight: 700 }}>{pct}%</span>
        <span style={{
          fontSize: 9,
          padding: '2px 5px',
          borderRadius: 4,
          background: colors.border + '33',
          color: colors.text,
          fontWeight: 600,
          letterSpacing: '0.03em',
        }}>
          {MASTERY_LABEL[node.status]}
        </span>
      </div>
    </div>
  );
}

const nodeTypes = { concept: ConceptNode };

// ── Layout helper ──────────────────────────────────────────────────────────

function layoutNodes(
  mapNodes: KnowledgeMapNode[],
): Node[] {
  // Group by topic, then place in a column-per-topic grid
  const topicGroups = new Map<string, KnowledgeMapNode[]>();
  for (const n of mapNodes) {
    if (!topicGroups.has(n.topicId)) topicGroups.set(n.topicId, []);
    topicGroups.get(n.topicId)!.push(n);
  }

  const result: Node[] = [];
  let colX = 0;
  const COL_WIDTH  = 240;
  const ROW_HEIGHT = 120;

  for (const [, group] of topicGroups) {
    const sorted = [...group].sort((a, b) => a.orderIndex - b.orderIndex);
    sorted.forEach((n, i) => {
      result.push({
        id:       n.id,
        type:     'concept',
        position: { x: colX, y: i * ROW_HEIGHT },
        data:     n as any,
      });
    });
    colX += COL_WIDTH;
  }
  return result;
}

// ── Component ──────────────────────────────────────────────────────────────

interface KnowledgeMapProps {
  map:              KnowledgeMap;
  onNodeClick?:     (node: KnowledgeMapNode) => void;
  height?:          number;
}

export default function KnowledgeMap({ map, onNodeClick, height = 520 }: KnowledgeMapProps) {
  const initNodes = useMemo(() => layoutNodes(map.nodes), [map.nodes]);
  const initEdges = useMemo<Edge[]>(() => map.edges.map((e) => ({
    id:           `${e.source}->${e.target}`,
    source:       e.source,
    target:       e.target,
    animated:     false,
    style:        { stroke: '#374151', strokeWidth: 1.5 },
    markerEnd:    { type: MarkerType.ArrowClosed, color: '#374151', width: 16, height: 16 },
  })), [map.edges]);

  const [nodes, , onNodesChange]     = useNodesState(initNodes);
  const [edges, , onEdgesChange]     = useEdgesState(initEdges);

  const handleNodeClick = useCallback((_: unknown, node: Node) => {
    onNodeClick?.(node.data as unknown as KnowledgeMapNode);
  }, [onNodeClick]);

  // Summary bar colours
  const { summary } = map;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Summary strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: 8,
        padding: '10px 14px',
        background: '#111827',
        borderRadius: 8,
        border: '1px solid #1f2937',
      }}>
        {[
          { label: 'Total', value: summary.totalConcepts, color: '#9ca3af' },
          { label: 'Mastered', value: summary.mastered, color: '#22c55e' },
          { label: 'Learning', value: summary.learning, color: '#3b82f6' },
          { label: 'Struggling', value: summary.struggling, color: '#ef4444' },
          { label: 'Completion', value: `${summary.completionPct}%`, color: '#f59e0b' },
        ].map((s) => (
          <div key={s.label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 10, color: '#6b7280' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Flow canvas */}
      <div style={{ height, borderRadius: 10, overflow: 'hidden', border: '1px solid #1f2937', background: '#0d1117' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.3}
          maxZoom={2}
          colorMode="dark"
        >
          <Background color="#1f2937" gap={20} />
          <Controls />
          <MiniMap
            nodeColor={(n) => STATUS_COLORS[(n.data as unknown as KnowledgeMapNode).status]?.dot ?? '#374151'}
            style={{ background: '#111827', border: '1px solid #1f2937' }}
          />
        </ReactFlow>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', padding: '4px 2px' }}>
        {Object.entries(STATUS_COLORS).map(([status, c]) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.dot }} />
            <span style={{ fontSize: 11, color: '#9ca3af' }}>
              {MASTERY_LABEL[status as KnowledgeMapNode['status']]}
            </span>
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontSize: 11, color: '#ef4444' }}>⚠</span>
          <span style={{ fontSize: 11, color: '#9ca3af' }}>Leech (needs intervention)</span>
        </div>
      </div>
    </div>
  );
}
