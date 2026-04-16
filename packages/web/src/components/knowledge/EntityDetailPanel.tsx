'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useKnowledgeGraphStore } from '@/stores/knowledgeGraphStore';
import { api } from '@/lib/api';
import type { KGEntity, KGEntityType } from '@jarvis/shared';

const typeColors: Record<KGEntityType, string> = {
  person: 'bg-blue-500/20 text-blue-300',
  technology: 'bg-green-500/20 text-green-300',
  concept: 'bg-purple-500/20 text-purple-300',
  place: 'bg-amber-500/20 text-amber-300',
  organization: 'bg-cyan-500/20 text-cyan-300',
  project: 'bg-pink-500/20 text-pink-300',
  event: 'bg-orange-500/20 text-orange-300',
  other: 'bg-zinc-500/20 text-zinc-300',
};

export default function EntityDetailPanel() {
  const entity = useKnowledgeGraphStore((s) => s.selectedEntity);
  const relationships = useKnowledgeGraphStore((s) => s.relationships);
  const entities = useKnowledgeGraphStore((s) => s.entities);
  const selectEntity = useKnowledgeGraphStore((s) => s.selectEntity);
  const deleteEntity = useKnowledgeGraphStore((s) => s.deleteEntity);
  const updateEntity = useKnowledgeGraphStore((s) => s.updateEntity);
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [sources, setSources] = useState<Array<{ session_id: string; excerpt: string; created_at: string }>>([]);

  useEffect(() => {
    if (entity) {
      setEditName(entity.name);
      setEditDesc(entity.description);
      setEditing(false);
      api.getEntitySources(entity.id).then((r) => setSources(r.sources)).catch(() => setSources([]));
    }
  }, [entity]);

  if (!entity) return null;

  const relatedRels = relationships.filter(
    (r) => r.source_entity_id === entity.id || r.target_entity_id === entity.id,
  );

  const relatedEntities = relatedRels.map((r) => {
    const otherId = r.source_entity_id === entity.id ? r.target_entity_id : r.source_entity_id;
    const other = entities.find((e) => e.id === otherId);
    return { relationship: r, entity: other, isSource: r.source_entity_id === entity.id };
  }).filter((r) => r.entity);

  const handleSave = async () => {
    await updateEntity(entity.id, { name: editName, description: editDesc });
    setEditing(false);
  };

  const handleDelete = async () => {
    await deleteEntity(entity.id);
  };

  return (
    <div className="fixed right-0 top-0 bottom-0 w-96 bg-sf-surface border-l border-sf-border z-40 overflow-y-auto shadow-2xl">
      {/* Header */}
      <div className="sticky top-0 bg-sf-surface/95 backdrop-blur-sm border-b border-sf-border px-4 py-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-sf-text truncate">{entity.name}</h2>
        <button
          onClick={() => selectEntity(null)}
          className="p-1 rounded hover:bg-sf-elevated text-sf-muted hover:text-sf-text transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="p-4 space-y-5">
        {/* Type badge */}
        <span className={`inline-block text-xs px-2 py-1 rounded-full capitalize ${typeColors[entity.entity_type]}`}>
          {entity.entity_type}
        </span>

        {/* Description */}
        {editing ? (
          <div className="space-y-2">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full bg-sf-elevated rounded-lg px-3 py-2 text-sm text-sf-text border border-sf-border outline-none focus:border-purple-500"
            />
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              rows={3}
              className="w-full bg-sf-elevated rounded-lg px-3 py-2 text-sm text-sf-text border border-sf-border outline-none focus:border-purple-500 resize-none"
            />
            <div className="flex gap-2">
              <button onClick={handleSave} className="px-3 py-1 text-xs bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30">
                Save
              </button>
              <button onClick={() => setEditing(false)} className="px-3 py-1 text-xs text-sf-muted hover:text-sf-text">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-sm text-sf-text leading-relaxed">{entity.description}</p>
            <div className="flex items-center gap-3 mt-2 text-xs text-sf-muted">
              <span>Mentioned {entity.mention_count}x</span>
              <span>First seen {new Date(entity.first_seen_at).toLocaleDateString()}</span>
            </div>
          </div>
        )}

        {/* Related entities */}
        {relatedEntities.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-sf-muted uppercase tracking-wider mb-2">Connections</h3>
            <div className="space-y-1">
              {relatedEntities.map(({ relationship: rel, entity: other, isSource }) => (
                <button
                  key={rel.id}
                  onClick={() => selectEntity(other!)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm hover:bg-sf-elevated transition-colors text-left"
                >
                  <span className="text-sf-muted text-xs">
                    {isSource ? `--${rel.label || rel.relationship_type}-->` : `<--${rel.label || rel.relationship_type}--`}
                  </span>
                  <span className="text-sf-text truncate">{other!.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded capitalize ml-auto ${typeColors[other!.entity_type]}`}>
                    {other!.entity_type}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Source sessions */}
        {sources.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-sf-muted uppercase tracking-wider mb-2">Sources</h3>
            <div className="space-y-1">
              {sources.map((src, i) => (
                <button
                  key={i}
                  onClick={() => src.session_id && router.push(`/?session=${src.session_id}`)}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-sf-elevated transition-colors"
                >
                  <p className="text-xs text-sf-text line-clamp-2">{src.excerpt}</p>
                  <p className="text-[10px] text-sf-muted mt-0.5">
                    {new Date(src.created_at).toLocaleDateString()}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2 border-t border-sf-border">
          <button
            onClick={() => setEditing(true)}
            className="px-3 py-1.5 text-xs bg-sf-elevated text-sf-text rounded-lg hover:bg-sf-card transition-colors"
          >
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="px-3 py-1.5 text-xs bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
