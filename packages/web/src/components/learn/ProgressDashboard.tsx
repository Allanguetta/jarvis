'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAdaptiveStore, StudentAnalytics, VelocityPoint } from '@/stores/adaptiveStore';
import KnowledgeMap from './KnowledgeMap';

// ── Mini SVG sparkline ─────────────────────────────────────────────────────

function Sparkline({ points, color = '#3b82f6', height = 40, width = 160 }: {
  points: number[];
  color?: string;
  height?: number;
  width?: number;
}) {
  if (points.length < 2) return null;

  const max = Math.max(...points, 0.01);
  const min = Math.min(...points);
  const range = max - min || 1;

  const pts = points.map((v, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  });

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── Donut chart (single value) ─────────────────────────────────────────────

function DonutChart({ value, max = 1, color = '#22c55e', size = 80 }: {
  value: number;
  max?: number;
  color?: string;
  size?: number;
}) {
  const r   = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const pct  = Math.min(1, value / max);
  const dash = pct * circ;

  return (
    <svg width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1f2937" strokeWidth={6} />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dasharray 0.6s ease' }}
      />
      <text x={size / 2} y={size / 2 + 5} textAnchor="middle" fill="#f3f4f6" fontSize={14} fontWeight={700}>
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

// ── Stat card ──────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color = '#f9fafb' }: {
  label:  string;
  value:  string | number;
  sub?:   string;
  color?: string;
}) {
  return (
    <div style={{
      background: '#111827', border: '1px solid #1f2937', borderRadius: 10,
      padding: '14px 16px',
    }}>
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 10, color: '#6b7280', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// ── Velocity chart ─────────────────────────────────────────────────────────

function VelocityChart({ points }: { points: VelocityPoint[] }) {
  if (!points.length) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#4b5563', fontSize: 13 }}>
        No activity data yet
      </div>
    );
  }

  const maxQ    = Math.max(...points.map((p) => p.questionsAnswered), 1);
  const w       = 480;
  const h       = 100;
  const padL    = 30;
  const padR    = 10;
  const usableW = w - padL - padR;
  const n       = points.length;

  const xOf = (i: number) => padL + (i / Math.max(n - 1, 1)) * usableW;
  const yRate  = (v: number) => h - 8 - v * (h - 20);
  const yCount = (v: number) => h - 8 - (v / maxQ) * (h - 20);

  const ratePts  = points.map((p, i) => `${xOf(i)},${yRate(p.correctRate)}`).join(' ');
  const countPts = points.map((p, i) => `${xOf(i)},${yCount(p.questionsAnswered)}`).join(' ');

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 8 }}>
        {[
          { color: '#22c55e', label: 'Correct rate' },
          { color: '#3b82f6', label: 'Questions answered' },
        ].map((l) => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 12, height: 3, background: l.color, borderRadius: 2 }} />
            <span style={{ fontSize: 10, color: '#9ca3af' }}>{l.label}</span>
          </div>
        ))}
      </div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <line
            key={v}
            x1={padL} x2={w - padR}
            y1={yRate(v)} y2={yRate(v)}
            stroke="#1f2937" strokeDasharray="3 3" strokeWidth={0.5}
          />
        ))}
        {/* Correct rate line */}
        <polyline points={ratePts} fill="none" stroke="#22c55e" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {/* Question count bars (subtle) */}
        {points.map((p, i) => (
          <rect
            key={i}
            x={xOf(i) - 3}
            y={yCount(p.questionsAnswered)}
            width={6}
            height={h - 8 - yCount(p.questionsAnswered)}
            fill="#3b82f633"
            rx={2}
          />
        ))}
        {/* X-axis labels (sparse) */}
        {points
          .filter((_, i) => i % Math.ceil(n / 6) === 0)
          .map((p, _i, arr) => {
            const origIdx = points.indexOf(p);
            return (
              <text
                key={p.date}
                x={xOf(origIdx)}
                y={h + 2}
                textAnchor="middle"
                fill="#4b5563"
                fontSize={9}
              >
                {p.date.slice(5)}
              </text>
            );
          })
        }
      </svg>
    </div>
  );
}

// ── Heatmap bar (time-to-mastery) ─────────────────────────────────────────

function MasteryBar({ mastery, label }: { mastery: number; label: string }) {
  const color =
    mastery >= 0.8 ? '#22c55e'
    : mastery >= 0.5 ? '#3b82f6'
    : mastery >= 0.2 ? '#f59e0b'
    : '#6b7280';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <div style={{ fontSize: 12, color: '#d1d5db', minWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </div>
      <div style={{ flex: 1, height: 8, background: '#1f2937', borderRadius: 4, overflow: 'hidden' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${mastery * 100}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ height: '100%', background: color, borderRadius: 4 }}
        />
      </div>
      <div style={{ fontSize: 11, color, minWidth: 32, textAlign: 'right', fontWeight: 700 }}>
        {Math.round(mastery * 100)}%
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

interface ProgressDashboardProps {
  courseId: string;
}

export default function ProgressDashboard({ courseId }: ProgressDashboardProps) {
  const { analytics, loadingAnalytics, loadAnalytics } = useAdaptiveStore();

  useEffect(() => {
    loadAnalytics(courseId);
  }, [courseId]);

  if (loadingAnalytics || !analytics) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
        Loading analytics…
      </div>
    );
  }

  const a   = analytics;
  const map = a.knowledgeMap;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '0 0 32px' }}>

      {/* ── Top stats ──────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
        <StatCard
          label="Ability Level"
          value={a.ability.label}
          sub={`θ = ${a.ability.theta.toFixed(2)} ±${a.ability.se.toFixed(2)}`}
          color="#f59e0b"
        />
        <StatCard
          label="Mastered"
          value={`${map.summary.mastered}/${map.summary.totalConcepts}`}
          sub={`${map.summary.completionPct}% complete`}
          color="#22c55e"
        />
        <StatCard
          label="Avg Mastery"
          value={`${Math.round(map.summary.avgMastery * 100)}%`}
          sub={`${map.summary.struggling} struggling`}
          color="#3b82f6"
        />
        <StatCard
          label="Study Streak"
          value={`${a.streakDays}d`}
          color="#f97316"
        />
        <StatCard
          label="Study Time"
          value={a.totalStudyMinutes >= 60
            ? `${Math.round(a.totalStudyMinutes / 60)}h`
            : `${a.totalStudyMinutes}m`}
          color="#a78bfa"
        />
      </div>

      {/* ── Knowledge Map ───────────────────────────────────────────────── */}
      <div style={{ background: '#0d1117', border: '1px solid #1f2937', borderRadius: 12, padding: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#f3f4f6', marginBottom: 14 }}>
          Knowledge Map
        </h3>
        <KnowledgeMap map={map} height={420} />
      </div>

      {/* ── Learning velocity ────────────────────────────────────────────── */}
      <div style={{ background: '#0d1117', border: '1px solid #1f2937', borderRadius: 12, padding: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#f3f4f6', marginBottom: 14 }}>
          Learning Velocity (last 30 days)
        </h3>
        <VelocityChart points={a.velocity} />
      </div>

      {/* ── Strengths & Weaknesses ───────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={{ background: '#0d1117', border: '1px solid #1f2937', borderRadius: 12, padding: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#22c55e', marginBottom: 14 }}>
            💪 Strengths
          </h3>
          {a.strengths.length === 0
            ? <div style={{ color: '#4b5563', fontSize: 12 }}>No data yet</div>
            : a.strengths.map((s) => (
              <MasteryBar key={s.conceptId} mastery={s.mastery} label={s.title} />
            ))
          }
        </div>
        <div style={{ background: '#0d1117', border: '1px solid #1f2937', borderRadius: 12, padding: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#ef4444', marginBottom: 14 }}>
            ⚡ Needs Work
          </h3>
          {a.weaknesses.length === 0
            ? <div style={{ color: '#4b5563', fontSize: 12 }}>No data yet</div>
            : a.weaknesses.map((s) => (
              <MasteryBar key={s.conceptId} mastery={s.mastery} label={s.title} />
            ))
          }
        </div>
      </div>

      {/* ── Time to mastery ──────────────────────────────────────────────── */}
      {a.timeEstimates.length > 0 && (
        <div style={{ background: '#0d1117', border: '1px solid #1f2937', borderRadius: 12, padding: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#f3f4f6', marginBottom: 14 }}>
            ⏱ Predicted Time to Mastery
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
            {a.timeEstimates.map((t) => (
              <div
                key={t.topicId}
                style={{
                  background: '#111827', border: '1px solid #1f2937', borderRadius: 8,
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: 12, color: '#d1d5db', marginBottom: 8, fontWeight: 600 }}>
                  {t.topicTitle}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <DonutChart value={t.masteryNow} size={60} color={
                    t.masteryNow >= 0.8 ? '#22c55e'
                    : t.masteryNow >= 0.5 ? '#3b82f6'
                    : '#f59e0b'
                  } />
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#f59e0b' }}>
                      {t.conceptsLeft === 0 ? 'Done!' : `~${t.daysToMastery}d`}
                    </div>
                    <div style={{ fontSize: 10, color: '#6b7280' }}>
                      {t.conceptsLeft} concept{t.conceptsLeft !== 1 ? 's' : ''} left
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
