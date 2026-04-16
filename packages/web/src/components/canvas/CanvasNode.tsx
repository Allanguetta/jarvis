'use client';

import { memo, useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { CanvasNodeType } from '@jarvis/shared';
import CanvasNodeDetail from './CanvasNodeDetail';

const nodeColors: Record<CanvasNodeType, { bg: string; border: string; header: string }> = {
  idea: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', header: 'bg-purple-500/20 text-purple-300' },
  research: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', header: 'bg-blue-500/20 text-blue-300' },
  code: { bg: 'bg-green-500/10', border: 'border-green-500/30', header: 'bg-green-500/20 text-green-300' },
  memory: { bg: 'bg-pink-500/10', border: 'border-pink-500/30', header: 'bg-pink-500/20 text-pink-300' },
  web_result: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', header: 'bg-cyan-500/20 text-cyan-300' },
  warning: { bg: 'bg-red-500/10', border: 'border-red-500/30', header: 'bg-red-500/20 text-red-300' },
};

const nodeIcons: Record<CanvasNodeType, string> = {
  idea: '💡',
  research: '🔍',
  code: '⚙️',
  memory: '🧠',
  web_result: '🌐',
  warning: '⚠️',
};

interface CanvasNodeProps {
  data: Record<string, unknown>;
}

function CanvasNodeComponent({ data }: CanvasNodeProps) {
  const [showDetail, setShowDetail] = useState(false);
  const nodeType = (data.nodeType as CanvasNodeType) || 'idea';
  const label = (data.label as string) || '';
  const content = (data.content as string) || '';
  const colors = nodeColors[nodeType] || nodeColors.idea;

  return (
    <>
      <Handle type="target" position={Position.Top} className="!bg-purple-500 !w-2 !h-2 !border-0" />
      <div
        className={`rounded-xl border ${colors.bg} ${colors.border} shadow-lg shadow-black/20 cursor-pointer transition-all hover:shadow-xl hover:scale-[1.02]`}
        onClick={() => setShowDetail(true)}
        style={{ width: 280, minHeight: 100 }}
      >
        {/* Header */}
        <div className={`flex items-center gap-2 px-3 py-2 rounded-t-xl ${colors.header}`}>
          <span className="text-sm">{nodeIcons[nodeType]}</span>
          <span className="text-xs font-semibold uppercase tracking-wider opacity-80">{nodeType}</span>
        </div>

        {/* Body */}
        <div className="px-3 py-2">
          <h3 className="text-sm font-semibold text-jarvis-text mb-1 line-clamp-1">{label}</h3>
          <p className="text-xs text-jarvis-muted line-clamp-3 leading-relaxed">{content}</p>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-purple-500 !w-2 !h-2 !border-0" />

      {showDetail && (
        <CanvasNodeDetail
          node={{ id: data.id as string, nodeType, label, content }}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  );
}

export default memo(CanvasNodeComponent);
