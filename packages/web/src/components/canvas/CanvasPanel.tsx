'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCanvasStore } from '@/stores/canvasStore';
import { computeLayout } from '@/lib/elkLayout';
import CanvasNodeComponent from './CanvasNode';

const nodeTypes = { // eslint-disable-line @typescript-eslint/no-explicit-any
  canvasNode: CanvasNodeComponent as any,
};

export default function CanvasPanel() {
  const { activeCanvas, canvasPanelOpen, closeCanvas } = useCanvasStore();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [layoutReady, setLayoutReady] = useState(false);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);

  // Compute layout when canvas data changes
  useEffect(() => {
    if (!activeCanvas) {
      setNodes([]);
      setEdges([]);
      return;
    }

    setLayoutReady(false);
    computeLayout(activeCanvas.nodes, activeCanvas.edges).then(({ nodes: flowNodes, edges: flowEdges }) => {
      setNodes(flowNodes as any); // eslint-disable-line @typescript-eslint/no-explicit-any
      setEdges(flowEdges as any); // eslint-disable-line @typescript-eslint/no-explicit-any
      setLayoutReady(true);
    });
  }, [activeCanvas, setNodes, setEdges]);

  const onNodeDragStop = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (activeCanvas) {
        updateNodePosition(activeCanvas.id, node.id, node.position.x, node.position.y);
      }
    },
    [activeCanvas, updateNodePosition],
  );

  if (!canvasPanelOpen || !activeCanvas) return null;

  return (
    <div className="flex flex-col h-full bg-jarvis-bg border-l border-jarvis-border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-jarvis-border bg-jarvis-surface/50">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-jarvis-text truncate">{activeCanvas.title}</h2>
          {activeCanvas.description && (
            <p className="text-xs text-jarvis-muted truncate mt-0.5">{activeCanvas.description}</p>
          )}
        </div>
        <button
          onClick={closeCanvas}
          className="p-2 rounded-lg text-jarvis-muted hover:text-jarvis-text hover:bg-jarvis-glass transition-colors flex-shrink-0 ml-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1" style={{ opacity: layoutReady ? 1 : 0, transition: 'opacity 0.3s' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          proOptions={{ hideAttribution: true }}
          className="canvas-flow"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#ffffff08" />
          <Controls
            className="!bg-jarvis-surface !border-jarvis-border !rounded-xl !shadow-lg [&>button]:!bg-jarvis-surface [&>button]:!border-jarvis-border [&>button]:!text-jarvis-muted [&>button:hover]:!bg-jarvis-glass [&>button:hover]:!text-jarvis-text"
          />
          <MiniMap
            className="!bg-jarvis-surface !border-jarvis-border !rounded-xl"
            nodeColor="#8b5cf6"
            maskColor="rgba(0,0,0,0.6)"
          />
        </ReactFlow>
      </div>
    </div>
  );
}
