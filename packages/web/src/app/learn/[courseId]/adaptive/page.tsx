'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdaptiveStore } from '@/stores/adaptiveStore';
import { useLearnStore }    from '@/stores/learnStore';
import ProgressDashboard    from '@/components/learn/ProgressDashboard';
import AdaptiveQuiz         from '@/components/learn/AdaptiveQuiz';
import KnowledgeMap         from '@/components/learn/KnowledgeMap';

// ── Tab system ─────────────────────────────────────────────────────────────

type Tab = 'overview' | 'map' | 'quiz' | 'review' | 'dashboard';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview',  label: 'Overview',    icon: '🏠' },
  { id: 'map',       label: 'Knowledge Map', icon: '🗺️' },
  { id: 'quiz',      label: 'Adaptive Quiz', icon: '🎯' },
  { id: 'review',    label: 'Review Queue',  icon: '🔁' },
  { id: 'dashboard', label: 'Analytics',     icon: '📊' },
];

// ── Review queue panel ─────────────────────────────────────────────────────

function ReviewQueuePanel({ courseId }: { courseId: string }) {
  const { reviewQueue, loadReviewQueue, submitSRReview, recordResponse } = useAdaptiveStore();
  const [reviewing, setReviewing] = useState<string | null>(null);

  useEffect(() => { loadReviewQueue(courseId); }, [courseId]);

  const handleReview = async (conceptId: string, correct: boolean) => {
    await submitSRReview({ conceptId, courseId, correct });
    await recordResponse({ conceptId, courseId, correct });
    setReviewing(null);
  };

  if (!reviewQueue) {
    return <div style={{ padding: 32, textAlign: 'center', color: '#6b7280' }}>Loading review queue…</div>;
  }

  const allItems = [...reviewQueue.dueReviews, ...reviewQueue.newConcepts];

  if (allItems.length === 0) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
        <div style={{ fontSize: 16, fontWeight: 600, color: '#f3f4f6', marginBottom: 4 }}>All caught up!</div>
        <div style={{ color: '#9ca3af', fontSize: 13 }}>No reviews due today. Come back tomorrow.</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Summary */}
      <div style={{ display: 'flex', gap: 10, padding: '12px 14px', background: '#111827', borderRadius: 8, border: '1px solid #1f2937' }}>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#f59e0b' }}>{reviewQueue.totalDue}</div>
          <div style={{ fontSize: 10, color: '#6b7280' }}>Due reviews</div>
        </div>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#3b82f6' }}>{reviewQueue.newConcepts.length}</div>
          <div style={{ fontSize: 10, color: '#6b7280' }}>New concepts</div>
        </div>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#22c55e' }}>{reviewQueue.estimatedMinutes}m</div>
          <div style={{ fontSize: 10, color: '#6b7280' }}>Est. time</div>
        </div>
      </div>

      {/* Items */}
      {allItems.map((item) => (
        <div
          key={item.conceptId}
          style={{
            background: '#111827', border: '1px solid #1f2937', borderRadius: 10, padding: '14px 16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#f3f4f6' }}>{item.conceptTitle}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>{item.topicTitle}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              {item.isLeech && (
                <span style={{ fontSize: 10, color: '#ef4444', background: '#2d1b1b', padding: '2px 6px', borderRadius: 4 }}>
                  ⚠ Leech
                </span>
              )}
              <span style={{
                fontSize: 10,
                color: item.masteryLevel >= 0.8 ? '#22c55e' : item.masteryLevel >= 0.4 ? '#3b82f6' : '#f59e0b',
              }}>
                {Math.round(item.masteryLevel * 100)}% mastery
              </span>
            </div>
          </div>

          {/* Mastery bar */}
          <div style={{ height: 4, background: '#1f2937', borderRadius: 2, overflow: 'hidden', marginBottom: 10 }}>
            <div style={{
              height: '100%', borderRadius: 2,
              width: `${item.masteryLevel * 100}%`,
              background: item.masteryLevel >= 0.8 ? '#22c55e' : item.masteryLevel >= 0.4 ? '#3b82f6' : '#f59e0b',
            }} />
          </div>

          {reviewing === item.conceptId ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#9ca3af', marginRight: 4 }}>Did you remember it?</span>
              <button
                onClick={() => handleReview(item.conceptId, true)}
                style={{ flex: 1, padding: '8px 0', background: '#052e16', color: '#86efac', border: '1px solid #16a34a', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: 12 }}
              >
                ✓ Yes
              </button>
              <button
                onClick={() => handleReview(item.conceptId, false)}
                style={{ flex: 1, padding: '8px 0', background: '#2d1b1b', color: '#fca5a5', border: '1px solid #dc2626', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: 12 }}
              >
                ✗ No
              </button>
            </div>
          ) : (
            <button
              onClick={() => setReviewing(item.conceptId)}
              style={{
                width: '100%', padding: '8px 0', background: '#1f2937', color: '#d1d5db',
                border: '1px solid #374151', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600,
              }}
            >
              Review now
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Overview panel ─────────────────────────────────────────────────────────

function OverviewPanel({ courseId }: { courseId: string }) {
  const { nextConcept, loadNextConcept, reviewQueue, loadReviewQueue, knowledgeMap, loadKnowledgeMap } = useAdaptiveStore();
  const router = useRouter();

  useEffect(() => {
    loadNextConcept(courseId);
    loadReviewQueue(courseId);
    loadKnowledgeMap(courseId);
  }, [courseId]);

  const summary = knowledgeMap?.summary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Progress ring + stats */}
      {summary && (
        <div style={{
          display: 'flex', gap: 16, alignItems: 'center',
          background: '#111827', border: '1px solid #1f2937', borderRadius: 12, padding: '16px 20px',
        }}>
          <svg width={80} height={80}>
            <circle cx={40} cy={40} r={34} fill="none" stroke="#1f2937" strokeWidth={7} />
            <circle
              cx={40} cy={40} r={34}
              fill="none" stroke="#22c55e" strokeWidth={7}
              strokeDasharray={`${(summary.completionPct / 100) * 2 * Math.PI * 34} ${2 * Math.PI * 34}`}
              strokeLinecap="round"
              transform="rotate(-90 40 40)"
            />
            <text x={40} y={45} textAnchor="middle" fill="#f3f4f6" fontSize={16} fontWeight={700}>
              {summary.completionPct}%
            </text>
          </svg>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#f3f4f6', marginBottom: 6 }}>Course Progress</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { label: 'Mastered', v: summary.mastered,   color: '#22c55e' },
                { label: 'Learning', v: summary.learning,   color: '#3b82f6' },
                { label: 'Struggling', v: summary.struggling, color: '#ef4444' },
              ].map((s) => (
                <div key={s.label}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: s.color }}>{s.v}</div>
                  <div style={{ fontSize: 10, color: '#6b7280' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Next recommended concept */}
      {nextConcept && (
        <div style={{ background: '#0c1a30', border: '1px solid #1d4ed8', borderRadius: 12, padding: '16px 20px' }}>
          <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Recommended next
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#93c5fd', marginBottom: 4 }}>
            {nextConcept.conceptTitle}
          </div>
          <div style={{ fontSize: 11, color: '#4b5563', marginBottom: 12 }}>
            {nextConcept.reason === 'spaced_review' && '🔁 Due for spaced review'}
            {nextConcept.reason === 'struggling_retry' && '⚡ Needs reinforcement'}
            {nextConcept.reason === 'zpd_new' && '📚 New — in your learning zone'}
            {nextConcept.reason === 'explore' && '🔍 Exploration'}
            {' · '}Predicted: {Math.round(nextConcept.predictedScore * 100)}% success
          </div>
          <button
            onClick={() => router.push(`/learn/${courseId}?concept=${nextConcept.conceptId}`)}
            style={{
              padding: '8px 18px', background: '#1d4ed8', color: '#fff',
              border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: 13,
            }}
          >
            Start learning →
          </button>
        </div>
      )}

      {/* Review count badge */}
      {reviewQueue && reviewQueue.totalDue > 0 && (
        <div style={{ background: '#1c2a1a', border: '1px solid #16a34a', borderRadius: 12, padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#86efac' }}>
              {reviewQueue.totalDue} review{reviewQueue.totalDue !== 1 ? 's' : ''} due
            </div>
            <div style={{ fontSize: 11, color: '#4b5563' }}>~{reviewQueue.estimatedMinutes} min estimated</div>
          </div>
          <button
            style={{ padding: '7px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 12 }}
            onClick={() => {/* switch to review tab */}}
          >
            Review now
          </button>
        </div>
      )}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function AdaptivePage() {
  const params   = useParams<{ courseId: string }>();
  const courseId = params.courseId;
  const router   = useRouter();
  const [tab, setTab] = useState<Tab>('overview');

  const { loadKnowledgeMap, knowledgeMap } = useAdaptiveStore();
  const { loadCourse, activeCourse }       = useLearnStore();

  useEffect(() => {
    loadCourse(courseId);
    loadKnowledgeMap(courseId);
  }, [courseId]);

  return (
    <div style={{ minHeight: '100vh', background: '#0d1117', color: '#f3f4f6' }}>
      {/* Top bar */}
      <div style={{
        borderBottom: '1px solid #1f2937', padding: '14px 24px',
        display: 'flex', alignItems: 'center', gap: 12, background: '#111827',
      }}>
        <button
          onClick={() => router.push(`/learn/${courseId}`)}
          style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 13 }}
        >
          ← Back to course
        </button>
        <span style={{ color: '#374151' }}>|</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#f3f4f6' }}>
          {activeCourse?.title ?? 'Adaptive Learning'} · Adaptive Engine
        </span>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: 2, padding: '0 24px',
        borderBottom: '1px solid #1f2937', background: '#111827', overflowX: 'auto',
      }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              borderBottom: tab === t.id ? '2px solid #3b82f6' : '2px solid transparent',
              color: tab === t.id ? '#93c5fd' : '#6b7280',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: tab === t.id ? 600 : 400,
              whiteSpace: 'nowrap',
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {tab === 'overview' && <OverviewPanel courseId={courseId} />}

            {tab === 'map' && knowledgeMap && (
              <KnowledgeMap
                map={knowledgeMap}
                height={560}
                onNodeClick={(n) => router.push(`/learn/${courseId}?concept=${n.id}`)}
              />
            )}

            {tab === 'quiz' && (
              <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: 12, padding: '8px 20px 20px' }}>
                <AdaptiveQuiz
                  courseId={courseId}
                  onComplete={() => setTimeout(() => setTab('dashboard'), 2000)}
                />
              </div>
            )}

            {tab === 'review' && <ReviewQueuePanel courseId={courseId} />}

            {tab === 'dashboard' && <ProgressDashboard courseId={courseId} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
