'use client';

import { useEffect, useState } from 'react';
import { useAuthInit } from '@/hooks/useAuthInit';
import { api } from '@/lib/api';
import type { RetrievalSession } from '@jarvis/shared';
import RecallPracticeView from '@/components/learn/RecallPracticeView';
import AppShell from '@/components/AppShell';

export default function ReviewPage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const [dueSessions, setDueSessions] = useState<(RetrievalSession & { topic_title?: string; course_title?: string })[]>([]);
  const [stats, setStats] = useState<{ totalSessions: number; avgCoverage: number; dueCount: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePractice, setActivePractice] = useState<{ topicId: string; courseId: string } | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    Promise.all([
      api.getDueRetrievalSessions().catch(() => []),
      api.getRetrievalStats().catch(() => null),
    ]).then(([sessions, statsData]) => {
      setDueSessions(sessions || []);
      if (statsData) setStats(statsData);
    }).finally(() => setLoading(false));
  }, [isLoaded, isSignedIn]);

  const handleStartPractice = (topicId: string, courseId: string) => {
    setActivePractice({ topicId, courseId });
  };

  const handleBackFromPractice = () => {
    setActivePractice(null);
    // Refresh data
    Promise.all([
      api.getDueRetrievalSessions().catch(() => []),
      api.getRetrievalStats().catch(() => null),
    ]).then(([sessions, statsData]) => {
      setDueSessions(sessions || []);
      if (statsData) setStats(statsData);
    });
  };

  // Active practice session
  if (activePractice) {
    return (
      <AppShell>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <RecallPracticeView
            topicId={activePractice.topicId}
            courseId={activePractice.courseId}
            onBack={handleBackFromPractice}
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-xl font-bold text-sf-text mb-1">Recall Practice</h1>
            <p className="text-[13px] text-sf-secondary">
              Strengthen your memory by writing what you remember — the most effective way to learn.
            </p>
          </div>

          {/* Stats */}
          {stats && !loading && (
            <div className="grid grid-cols-3 gap-3 mb-8">
              <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
                <p className="text-2xl font-bold text-sf-text">{stats.totalSessions}</p>
                <p className="text-[11px] text-sf-muted uppercase tracking-wider mt-0.5">Sessions</p>
              </div>
              <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
                <p className="text-2xl font-bold text-sf-text">{stats.avgCoverage}%</p>
                <p className="text-[11px] text-sf-muted uppercase tracking-wider mt-0.5">Avg Coverage</p>
              </div>
              <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
                <p className={`text-2xl font-bold ${stats.dueCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>{stats.dueCount}</p>
                <p className="text-[11px] text-sf-muted uppercase tracking-wider mt-0.5">Due Now</p>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-sf-card border border-sf-border rounded-xl animate-pulse" />
              ))}
            </div>
          )}

          {/* Due sessions */}
          {!loading && dueSessions.length > 0 && (
            <div>
              <h3 className="sf-label text-sf-muted mb-3">DUE FOR PRACTICE</h3>
              <div className="space-y-2.5">
                {dueSessions.map((session) => {
                  const daysSince = session.completed_at
                    ? Math.floor((Date.now() - new Date(session.completed_at).getTime()) / 86400000)
                    : 0;
                  const coverageColor = session.total_coverage >= 70 ? 'text-emerald-400' : session.total_coverage >= 50 ? 'text-amber-400' : 'text-sf-coral';

                  return (
                    <button
                      key={session.id}
                      onClick={() => handleStartPractice(session.topic_id, session.course_id)}
                      className="w-full bg-sf-card border border-sf-border-sub rounded-xl p-4 text-left hover:bg-sf-elevated transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-sf-accent/10 border border-sf-accent/15 flex items-center justify-center flex-shrink-0">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-sf-accent">
                            <path d="M12 2a7 7 0 017 7c0 3-2 5-4 6.5V17H9v-1.5C7 14 5 12 5 9a7 7 0 017-7z" />
                            <path d="M9 21h6" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-semibold text-sf-text truncate group-hover:text-sf-accent transition-colors">
                            {session.topic_title || 'Topic'}
                          </p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-[11px] text-sf-muted">{session.course_title}</span>
                            {session.total_coverage > 0 && (
                              <span className={`text-[11px] font-medium ${coverageColor}`}>
                                Last: {session.total_coverage}%
                              </span>
                            )}
                            {daysSince > 0 && (
                              <span className="text-[11px] text-sf-muted/50">{daysSince}d ago</span>
                            )}
                          </div>
                        </div>
                        <div className="text-[12px] font-semibold text-sf-accent bg-sf-accent/10 px-3 py-1.5 rounded-lg group-hover:bg-sf-accent group-hover:text-white transition-colors">
                          Practice
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty state */}
          {!loading && dueSessions.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/15 flex items-center justify-center mx-auto mb-4">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald-400">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <h3 className="text-[15px] font-semibold text-sf-text mb-1">All caught up!</h3>
              <p className="text-[13px] text-sf-secondary max-w-sm mx-auto">
                No recall sessions due right now. Complete lessons in your courses and use the "Recall" button to start practicing.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
