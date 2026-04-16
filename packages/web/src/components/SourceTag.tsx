'use client';

import type { SearchResult } from '@jarvis/shared';
import { useCanvasStore } from '@/stores/canvasStore';

interface SourceTagProps {
  source: SearchResult;
}

const sourceStyles = {
  web: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  memory: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  document: 'bg-green-500/10 text-green-400 border-green-500/20',
};

const sourceLabels = {
  web: 'Web',
  memory: 'Memory',
  document: 'Docs',
};

const sourceToNodeType = {
  web: 'web_result' as const,
  memory: 'memory' as const,
  document: 'research' as const,
};

export default function SourceTag({ source }: SourceTagProps) {
  const { activeCanvas, canvasPanelOpen, addNodeToCanvas } = useCanvasStore();

  const handleAddToCanvas = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeCanvas) return;
    addNodeToCanvas(activeCanvas.id, {
      id: crypto.randomUUID(),
      nodeType: sourceToNodeType[source.source],
      label: source.title,
      content: source.content,
    });
  };

  const tag = (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${sourceStyles[source.source]}`}
    >
      {sourceLabels[source.source]}
      <span className="opacity-70 truncate max-w-[120px]">{source.title}</span>
    </span>
  );

  const wrapper = source.url ? (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
      {tag}
    </a>
  ) : tag;

  return (
    <span className="group/source inline-flex items-center gap-0.5">
      {wrapper}
      {activeCanvas && canvasPanelOpen && (
        <button
          onClick={handleAddToCanvas}
          className="opacity-0 group-hover/source:opacity-100 p-0.5 rounded text-jarvis-muted hover:text-purple-400 hover:bg-purple-500/10 transition-all"
          title="Add to canvas"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}
    </span>
  );
}
