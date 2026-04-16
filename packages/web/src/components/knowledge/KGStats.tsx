'use client';

import { useKnowledgeGraphStore } from '@/stores/knowledgeGraphStore';

const typeColors: Record<string, string> = {
  person: 'text-blue-400',
  technology: 'text-green-400',
  concept: 'text-purple-400',
  place: 'text-amber-400',
  organization: 'text-cyan-400',
  project: 'text-pink-400',
  event: 'text-orange-400',
  other: 'text-zinc-400',
};

export default function KGStats() {
  const stats = useKnowledgeGraphStore((s) => s.stats);

  if (!stats) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-jarvis-muted uppercase tracking-wider">Statistics</h3>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-jarvis-glass rounded-lg px-3 py-2 text-center">
          <div className="text-lg font-bold text-jarvis-text">{stats.total_entities}</div>
          <div className="text-[10px] text-jarvis-muted">Entities</div>
        </div>
        <div className="bg-jarvis-glass rounded-lg px-3 py-2 text-center">
          <div className="text-lg font-bold text-jarvis-text">{stats.total_relationships}</div>
          <div className="text-[10px] text-jarvis-muted">Connections</div>
        </div>
      </div>

      {Object.keys(stats.by_type).length > 0 && (
        <div className="space-y-1">
          {Object.entries(stats.by_type)
            .sort(([, a], [, b]) => b - a)
            .map(([type, count]) => (
              <div key={type} className="flex items-center justify-between text-xs">
                <span className={`capitalize ${typeColors[type] || 'text-jarvis-muted'}`}>{type}</span>
                <span className="text-jarvis-muted">{count}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
