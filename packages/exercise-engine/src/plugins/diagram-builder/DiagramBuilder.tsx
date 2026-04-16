'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { DiagramBuilderConfig, DiagramBuilderAnswer } from '../../schemas/plugins/diagram-builder.schema.js';

const NODE_WIDTH = 120;
const NODE_HEIGHT = 44;

type DiagramNode = DiagramBuilderAnswer['nodes'][number];
type DiagramEdge = DiagramBuilderAnswer['edges'][number];

const NODE_COLORS: Record<string, string> = {
  start: 'bg-sf-success/20 border-sf-success text-sf-success',
  end: 'bg-sf-coral/20 border-sf-coral text-sf-coral',
  process: 'bg-sf-accent-light border-sf-accent/40 text-sf-accent',
  decision: 'bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-400',
  entity: 'bg-sf-teal/10 border-sf-teal/40 text-sf-teal',
  state: 'bg-purple-500/10 border-purple-500/40 text-purple-600 dark:text-purple-400',
  component: 'bg-sf-surface border-sf-border text-sf-text',
};

export function DiagramBuilderRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<DiagramBuilderConfig, DiagramBuilderAnswer>) {
  const { config } = definition;
  const svgRef = useRef<SVGSVGElement>(null);

  const initialNodes: DiagramNode[] = (config.initialState?.nodes ?? config.availableNodes).map(
    (n, i) => ({ ...n, x: 60 + (i % 4) * 160, y: 40 + Math.floor(i / 4) * 100 }),
  );

  const [nodes, setNodes] = useState<DiagramNode[]>(
    state.currentAnswer?.nodes ?? initialNodes,
  );
  const [edges, setEdges] = useState<DiagramEdge[]>(
    state.currentAnswer?.edges ?? config.initialState?.edges ?? [],
  );
  const [dragging, setDragging] = useState<{ id: string; ox: number; oy: number } | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);

  // Sync back to answer whenever nodes/edges change
  useEffect(() => {
    onAnswerChange({ nodes, edges });
  }, [nodes, edges]);

  const handleMouseDown = (e: React.MouseEvent, nodeId: string) => {
    if (isReadOnly) return;
    if (e.shiftKey) {
      // Shift+click = start connecting
      setConnecting(nodeId);
      return;
    }
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    setDragging({ id: nodeId, ox: e.clientX - (node.x ?? 0), oy: e.clientY - (node.y ?? 0) });
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging) return;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === dragging.id
            ? { ...n, x: e.clientX - dragging.ox, y: e.clientY - dragging.oy }
            : n,
        ),
      );
    },
    [dragging],
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent, targetId?: string) => {
      if (connecting && targetId && targetId !== connecting) {
        const newEdge: DiagramEdge = {
          id: `${connecting}->${targetId}-${Date.now()}`,
          source: connecting,
          target: targetId,
        };
        setEdges((prev) => [...prev, newEdge]);
      }
      setDragging(null);
      setConnecting(null);
    },
    [connecting],
  );

  const deleteEdge = (edgeId: string) => {
    if (isReadOnly) return;
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
  };

  const CANVAS_W = 700;
  const CANVAS_H = 400;

  return (
    <div className="space-y-3">
      {/* Instructions */}
      <p className="text-xs text-sf-muted">
        Drag nodes to position them. <strong>Shift+click</strong> a node, then click another to connect them. Click an arrow to delete it.
      </p>

      {/* Canvas */}
      <div className="rounded-xl border border-sf-border overflow-hidden bg-sf-bg relative"
        style={{ cursor: connecting ? 'crosshair' : 'default' }}>
        <svg
          ref={svgRef}
          width="100%"
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          onMouseMove={handleMouseMove}
          onMouseUp={(e) => handleMouseUp(e)}
          className="select-none"
        >
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-sf-muted" fill="var(--color-sf-muted, #9C9C9C)" />
            </marker>
          </defs>

          {/* Edges */}
          {edges.map((edge) => {
            const src = nodes.find((n) => n.id === edge.source);
            const tgt = nodes.find((n) => n.id === edge.target);
            if (!src || !tgt) return null;
            const x1 = (src.x ?? 0) + NODE_WIDTH / 2;
            const y1 = (src.y ?? 0) + NODE_HEIGHT / 2;
            const x2 = (tgt.x ?? 0) + NODE_WIDTH / 2;
            const y2 = (tgt.y ?? 0) + NODE_HEIGHT / 2;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;

            return (
              <g key={edge.id}>
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke="var(--color-sf-muted, #9C9C9C)"
                  strokeWidth="1.5"
                  markerEnd="url(#arrowhead)"
                  className="cursor-pointer hover:stroke-sf-coral"
                  onClick={() => deleteEdge(edge.id)}
                />
                {edge.label && (
                  <text x={mx} y={my - 6} textAnchor="middle"
                    className="fill-sf-secondary text-[10px]" fontSize="10">
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const x = node.x ?? 0;
            const y = node.y ?? 0;
            const isConnecting = connecting === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y})`}
                onMouseDown={(e) => handleMouseDown(e, node.id)}
                onMouseUp={(e) => handleMouseUp(e, node.id)}
                style={{ cursor: isReadOnly ? 'default' : dragging?.id === node.id ? 'grabbing' : 'grab' }}
              >
                <rect
                  width={NODE_WIDTH} height={NODE_HEIGHT}
                  rx="8"
                  fill={isConnecting ? 'var(--color-sf-accent)' : 'var(--color-sf-card, white)'}
                  stroke={isConnecting ? 'var(--color-sf-accent)' : 'var(--color-sf-border, #E8E5E0)'}
                  strokeWidth="1.5"
                />
                <text
                  x={NODE_WIDTH / 2} y={NODE_HEIGHT / 2 + 4}
                  textAnchor="middle"
                  className="text-[11px]"
                  fontSize="11"
                  fill={isConnecting ? 'white' : 'var(--color-sf-text, #1A1A1A)'}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Required connections checklist */}
      {config.requiredConnections.length > 0 && (
        <div className="rounded-lg border border-sf-border bg-sf-surface p-3">
          <p className="sf-label mb-2">Required Connections</p>
          <div className="space-y-1">
            {config.requiredConnections.map((req) => {
              const found = edges.some(
                (e) => e.source === req.source && e.target === req.target,
              );
              return (
                <div key={`${req.source}-${req.target}`} className="flex items-center gap-2 text-xs">
                  <span className={found ? 'text-sf-success' : 'text-sf-muted'}>
                    {found ? '✓' : '○'}
                  </span>
                  <span className="text-sf-secondary">
                    {req.source} → {req.target}
                    {req.label && <span className="text-sf-muted ml-1">({req.label})</span>}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
