'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface ConnectionBridgeProps {
  conceptId: string;
  onNavigate?: (conceptId: string) => void;
}

interface ConnectionItem {
  id: string;
  title: string;
  relationship?: string;
  topic_title?: string;
  mastery_level?: number;
  course_title?: string;
}

export default function ConnectionBridge({ conceptId, onNavigate }: ConnectionBridgeProps) {
  const [connections, setConnections] = useState<{
    buildingOn: ConnectionItem[];
    leadsTo: ConnectionItem[];
    crossLinks: ConnectionItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.getLessonConnections(conceptId)
      .then(setConnections)
      .catch(() => setConnections(null))
      .finally(() => setLoading(false));
  }, [conceptId]);

  if (loading) return null;
  if (!connections) return null;

  const { buildingOn, leadsTo, crossLinks } = connections;
  const hasAny = buildingOn.length > 0 || leadsTo.length > 0 || crossLinks.length > 0;
  if (!hasAny) return null;

  return (
    <div className="mt-8 border border-purple-500/10 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-purple-500/5 border-b border-purple-500/10 flex items-center gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-500">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
        </svg>
        <span className="text-[13px] font-semibold text-sf-text">Concept Connections</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Building On (prerequisites) */}
        {buildingOn.length > 0 && (
          <div>
            <p className="text-[10px] text-blue-500/60 uppercase tracking-wider font-semibold mb-2">Building On</p>
            <div className="flex flex-wrap gap-2">
              {buildingOn.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate?.(item.id)}
                  className="px-3 py-2 bg-blue-500/5 border border-blue-500/10 rounded-lg text-left hover:border-blue-500/25 transition-all group"
                >
                  <p className="text-[12px] text-sf-text font-medium group-hover:text-blue-500 transition-colors">{item.title}</p>
                  {item.relationship && (
                    <p className="text-[10px] text-sf-muted/40 mt-0.5">{item.relationship}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Leads To (next concepts) */}
        {leadsTo.length > 0 && (
          <div>
            <p className="text-[10px] text-emerald-500/60 uppercase tracking-wider font-semibold mb-2">Leads To</p>
            <div className="flex flex-wrap gap-2">
              {leadsTo.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate?.(item.id)}
                  className="px-3 py-2 bg-emerald-500/5 border border-emerald-500/10 rounded-lg text-left hover:border-emerald-500/25 transition-all group"
                >
                  <p className="text-[12px] text-sf-text font-medium group-hover:text-emerald-500 transition-colors">{item.title}</p>
                  {item.topic_title && (
                    <p className="text-[10px] text-sf-muted/40 mt-0.5">{item.topic_title}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Cross Links */}
        {crossLinks.length > 0 && (
          <div>
            <p className="text-[10px] text-purple-500/60 uppercase tracking-wider font-semibold mb-2">Related Across Courses</p>
            <div className="flex flex-wrap gap-2">
              {crossLinks.map((item, i) => (
                <div
                  key={`${item.id}-${i}`}
                  className="px-3 py-2 bg-purple-500/5 border border-purple-500/10 rounded-lg"
                >
                  <p className="text-[12px] text-sf-text font-medium">{item.title}</p>
                  {item.relationship && (
                    <p className="text-[10px] text-purple-500/40 mt-0.5">{item.relationship}</p>
                  )}
                  {item.course_title && (
                    <p className="text-[10px] text-sf-muted/30 mt-0.5">{item.course_title}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
