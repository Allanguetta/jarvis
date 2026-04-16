'use client';

import React, { useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { DragAndDropConfig, DragAndDropAnswer } from '../../schemas/plugins/drag-and-drop.schema.js';

export function DragAndDropRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<DragAndDropConfig, DragAndDropAnswer>) {
  const { config } = definition;
  const userMapping = state.currentAnswer?.userMapping ?? {};

  // Track dragging state
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Items not yet placed in any zone
  const placedItems = new Set(Object.values(userMapping).flat());
  const unplacedItems = config.items.filter((item) => !placedItems.has(item.id));

  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    e.dataTransfer.setData('itemId', itemId);
    setDraggingId(itemId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, zoneId: string) => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('itemId');
    if (!itemId || isReadOnly) return;

    // Remove item from any existing zone
    const newMapping = Object.fromEntries(
      Object.entries(userMapping).map(([z, items]) => [z, items.filter((i) => i !== itemId)]),
    );

    // Add to target zone
    newMapping[zoneId] = [...(newMapping[zoneId] ?? []), itemId];
    onAnswerChange({ userMapping: newMapping });
    setDraggingId(null);
  };

  const handleDropToUnplaced = (e: React.DragEvent) => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('itemId');
    if (!itemId || isReadOnly) return;
    const newMapping = Object.fromEntries(
      Object.entries(userMapping).map(([z, items]) => [z, items.filter((i) => i !== itemId)]),
    );
    onAnswerChange({ userMapping: newMapping });
    setDraggingId(null);
  };

  const getZoneStatus = (zoneId: string) => {
    if (!state.lastResult) return 'neutral';
    const item = state.lastResult.breakdown?.find((b) => b.id === zoneId);
    return item?.correct ? 'correct' : 'wrong';
  };

  return (
    <div className="space-y-4">
      {/* Item bank */}
      <div
        onDragOver={handleDragOver}
        onDrop={handleDropToUnplaced}
        className="min-h-[52px] rounded-xl border border-dashed border-sf-border p-3 flex flex-wrap gap-2"
      >
        <p className="sf-label w-full mb-1">Items</p>
        {unplacedItems.map((item) => (
          <div
            key={item.id}
            draggable={!isReadOnly}
            onDragStart={(e) => handleDragStart(e, item.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border border-sf-border bg-sf-card text-sm cursor-grab select-none
              hover:border-sf-accent/50 hover:bg-sf-accent-light transition-colors
              ${draggingId === item.id ? 'opacity-40' : ''}
              ${isReadOnly ? 'cursor-default' : ''}`}
          >
            <svg width="10" height="14" viewBox="0 0 10 14" fill="none" className="text-sf-muted">
              <circle cx="3" cy="2" r="1.5" fill="currentColor"/>
              <circle cx="7" cy="2" r="1.5" fill="currentColor"/>
              <circle cx="3" cy="7" r="1.5" fill="currentColor"/>
              <circle cx="7" cy="7" r="1.5" fill="currentColor"/>
              <circle cx="3" cy="12" r="1.5" fill="currentColor"/>
              <circle cx="7" cy="12" r="1.5" fill="currentColor"/>
            </svg>
            {item.label}
          </div>
        ))}
        {unplacedItems.length === 0 && (
          <p className="text-xs text-sf-muted">All items placed</p>
        )}
      </div>

      {/* Drop zones */}
      <div className={`grid gap-3 ${config.zones.length <= 2 ? 'grid-cols-2' : config.zones.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {config.zones.map((zone) => {
          const status = getZoneStatus(zone.id);
          const zoneItems = (userMapping[zone.id] ?? [])
            .map((id) => config.items.find((item) => item.id === id))
            .filter(Boolean);

          return (
            <div
              key={zone.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, zone.id)}
              className={`min-h-[80px] rounded-xl border-2 border-dashed p-3 transition-colors
                ${status === 'correct' ? 'border-sf-success bg-sf-success/5' :
                  status === 'wrong' ? 'border-sf-coral bg-sf-coral/5' :
                  'border-sf-border hover:border-sf-accent/40 bg-sf-surface'}`}
            >
              <p className="sf-label mb-2">{zone.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {zoneItems.map((item) => item && (
                  <div
                    key={item.id}
                    draggable={!isReadOnly}
                    onDragStart={(e) => handleDragStart(e, item.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sf-accent-light border border-sf-accent/20 text-sf-accent text-xs cursor-grab"
                  >
                    {item.label}
                  </div>
                ))}
                {zoneItems.length === 0 && (
                  <p className="text-xs text-sf-muted/60 italic">Drop here</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
