'use client';

import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { KGEntityType } from '@jarvis/shared';

const entityColors: Record<KGEntityType, { bg: string; border: string; text: string; glow: string }> = {
  person: { bg: 'bg-blue-500/20', border: 'border-blue-400/40', text: 'text-blue-300', glow: 'shadow-blue-500/30' },
  technology: { bg: 'bg-green-500/20', border: 'border-green-400/40', text: 'text-green-300', glow: 'shadow-green-500/30' },
  concept: { bg: 'bg-purple-500/20', border: 'border-purple-400/40', text: 'text-purple-300', glow: 'shadow-purple-500/30' },
  place: { bg: 'bg-amber-500/20', border: 'border-amber-400/40', text: 'text-amber-300', glow: 'shadow-amber-500/30' },
  organization: { bg: 'bg-cyan-500/20', border: 'border-cyan-400/40', text: 'text-cyan-300', glow: 'shadow-cyan-500/30' },
  project: { bg: 'bg-pink-500/20', border: 'border-pink-400/40', text: 'text-pink-300', glow: 'shadow-pink-500/30' },
  event: { bg: 'bg-orange-500/20', border: 'border-orange-400/40', text: 'text-orange-300', glow: 'shadow-orange-500/30' },
  other: { bg: 'bg-zinc-500/20', border: 'border-zinc-400/40', text: 'text-zinc-300', glow: 'shadow-zinc-500/30' },
};

const entityIcons: Record<KGEntityType, string> = {
  person: '\u{1F464}',
  technology: '\u{2699}\u{FE0F}',
  concept: '\u{1F4A1}',
  place: '\u{1F4CD}',
  organization: '\u{1F3E2}',
  project: '\u{1F4C1}',
  event: '\u{1F4C5}',
  other: '\u{1F50D}',
};

interface KGNodeProps {
  data: Record<string, unknown>;
}

function KGNodeComponent({ data }: KGNodeProps) {
  const entityType = (data.entity_type as KGEntityType) || 'other';
  const name = (data.name as string) || '';
  const mentionCount = (data.mention_count as number) || 1;
  const colors = entityColors[entityType] || entityColors.other;
  const isHighMention = mentionCount >= 5;

  return (
    <>
      <Handle type="target" position={Position.Top} className="!bg-purple-500 !w-1.5 !h-1.5 !border-0 !opacity-0" />
      <div
        className={`rounded-full border ${colors.bg} ${colors.border} flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-110 ${isHighMention ? `shadow-lg ${colors.glow}` : ''}`}
        style={{ width: '100%', height: '100%' }}
      >
        <span className="text-lg">{entityIcons[entityType]}</span>
        <span className={`text-[10px] font-semibold ${colors.text} text-center leading-tight px-1 line-clamp-2 max-w-full`}>
          {name}
        </span>
        {mentionCount > 1 && (
          <span className="text-[8px] text-sf-muted">x{mentionCount}</span>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-purple-500 !w-1.5 !h-1.5 !border-0 !opacity-0" />
    </>
  );
}

export default memo(KGNodeComponent);
