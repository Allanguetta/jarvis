'use client';

import { useKnowledgeGraphStore } from '@/stores/knowledgeGraphStore';
import type { KGEntityType } from '@jarvis/shared';

const ALL_TYPES: KGEntityType[] = ['person', 'technology', 'concept', 'place', 'organization', 'project', 'event', 'other'];

const typeColors: Record<KGEntityType, string> = {
  person: 'bg-blue-500',
  technology: 'bg-green-500',
  concept: 'bg-purple-500',
  place: 'bg-amber-500',
  organization: 'bg-cyan-500',
  project: 'bg-pink-500',
  event: 'bg-orange-500',
  other: 'bg-zinc-500',
};

export default function KGFilterPanel() {
  const filters = useKnowledgeGraphStore((s) => s.filters);
  const setFilters = useKnowledgeGraphStore((s) => s.setFilters);

  const toggleType = (type: KGEntityType) => {
    const current = filters.entityTypes;
    const next = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    setFilters({ entityTypes: next });
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xs font-semibold text-sf-muted uppercase tracking-wider mb-2">Entity Types</h3>
        <div className="space-y-1">
          {ALL_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => toggleType(type)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors ${
                filters.entityTypes.length === 0 || filters.entityTypes.includes(type)
                  ? 'text-sf-text bg-sf-elevated'
                  : 'text-sf-muted hover:text-sf-text'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${typeColors[type]}`} />
              <span className="capitalize">{type}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-sf-muted uppercase tracking-wider mb-2">
          Min Mentions: {filters.minMentions}
        </h3>
        <input
          type="range"
          min={0}
          max={20}
          value={filters.minMentions}
          onChange={(e) => setFilters({ minMentions: parseInt(e.target.value, 10) })}
          className="w-full accent-purple-500"
        />
      </div>

      {(filters.entityTypes.length > 0 || filters.minMentions > 0) && (
        <button
          onClick={() => setFilters({ entityTypes: [], minMentions: 0 })}
          className="w-full text-xs text-sf-muted hover:text-sf-text py-1"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
