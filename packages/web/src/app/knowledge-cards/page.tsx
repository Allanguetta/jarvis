'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthInit } from '@/hooks/useAuthInit';
import { api } from '@/lib/api';

interface KnowledgeCard {
  term: string;
  definition: string;
  example?: string;
  lessonTitle: string;
  sectionTitle: string;
  courseTitle: string;
  courseId: string;
  conceptId: string;
}

export default function KnowledgeCardsPage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const router = useRouter();
  const [cards, setCards] = useState<KnowledgeCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    loadCards();
  }, [isLoaded, isSignedIn]);

  const loadCards = async (q?: string) => {
    setLoading(true);
    try {
      const data = await api.getKnowledgeCards(undefined, q);
      setCards(data.cards);
    } catch { /* */ }
    setLoading(false);
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadCards(search || undefined);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search]);

  // Group by course
  const grouped = cards.reduce<Record<string, KnowledgeCard[]>>((acc, card) => {
    if (!acc[card.courseTitle]) acc[card.courseTitle] = [];
    acc[card.courseTitle].push(card);
    return acc;
  }, {});

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-sf-text mb-1">Knowledge Cards</h1>
        <p className="text-sm text-sf-secondary">Every key concept you've encountered across all courses</p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sf-card border border-sf-border-sub">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-muted">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search terms and definitions..."
            className="bg-transparent text-[13px] text-sf-text placeholder:text-sf-muted/40 outline-none w-full"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-sf-muted/40 hover:text-sf-muted">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : cards.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-14 h-14 rounded-2xl bg-sf-card flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-accent">
              <rect x="2" y="4" width="20" height="16" rx="2" /><path d="M12 4v16M2 12h20" />
            </svg>
          </div>
          <h3 className="text-sf-text font-semibold mb-1">{search ? 'No matching terms' : 'No knowledge cards yet'}</h3>
          <p className="text-sm text-sf-secondary">
            {search ? 'Try a different search term' : 'Complete lessons to build your knowledge library'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([courseTitle, courseCards]) => (
            <div key={courseTitle}>
              <p className="sf-label text-sf-muted mb-3">{courseTitle}</p>
              <div className="space-y-2">
                {courseCards.map((card, i) => {
                  const globalIdx = cards.indexOf(card);
                  const isExpanded = expandedIdx === globalIdx;
                  return (
                    <button
                      key={`${card.conceptId}-${card.term}-${i}`}
                      onClick={() => setExpandedIdx(isExpanded ? null : globalIdx)}
                      className="w-full text-left bg-sf-card border border-sf-border-sub rounded-xl p-4 hover:bg-sf-elevated transition-all"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-sf-accent mt-2 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[14px] font-semibold text-sf-text">{card.term}</h4>
                          <p className={`text-[13px] text-sf-secondary leading-relaxed mt-1 ${isExpanded ? '' : 'line-clamp-2'}`}>
                            {card.definition}
                          </p>
                          {isExpanded && card.example && (
                            <p className="text-[12px] text-sf-muted mt-2 italic">e.g. {card.example}</p>
                          )}
                          {isExpanded && (
                            <div className="flex items-center gap-3 mt-3 pt-2 border-t border-sf-border-sub">
                              <span className="text-[10px] text-sf-muted">{card.sectionTitle}</span>
                              <span className="text-[10px] text-sf-muted/40">|</span>
                              <button
                                onClick={(e) => { e.stopPropagation(); router.push(`/learn/${card.courseId}`); }}
                                className="text-[10px] text-sf-accent hover:text-sf-accent/80 transition-colors"
                              >
                                Go to lesson
                              </button>
                            </div>
                          )}
                        </div>
                        <svg
                          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                          className={`text-sf-muted/30 flex-shrink-0 mt-1 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <p className="text-center sf-label text-sf-muted/40 pt-4">{cards.length} term{cards.length !== 1 ? 's' : ''} across {Object.keys(grouped).length} course{Object.keys(grouped).length !== 1 ? 's' : ''}</p>
        </div>
      )}
    </div>
  );
}
