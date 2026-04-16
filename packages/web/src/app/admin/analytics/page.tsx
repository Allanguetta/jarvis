'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface DailyActivity {
  date: string;
  session_count: number;
  unique_users: number;
  total_seconds: number;
}

interface PopularCourse {
  id: string;
  title: string;
  enrollments: number;
}

interface FunnelCourse {
  id: string;
  title: string;
  total_concepts: number;
  enrolled: number;
  started: number;
  completed: number;
}

interface StrugglingConcept {
  id: string;
  title: string;
  course_id: string;
  course_title: string;
  struggling_count: number;
  avg_mastery: number;
}

interface AnalyticsOverview {
  dailyActivity: DailyActivity[];
  popularCourses: PopularCourse[];
  completionFunnel: FunnelCourse[];
}

export default function AdminAnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [struggling, setStruggling] = useState<StrugglingConcept[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [overviewData, strugglingData] = await Promise.all([
          api.adminGetAnalyticsOverview(),
          api.adminGetStrugglingConcepts(),
        ]);
        setOverview(overviewData as AnalyticsOverview);
        setStruggling(strugglingData as StrugglingConcept[]);
      } catch (err: any) {
        setError(err.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-7 h-7 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-3">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-red-400">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <p className="text-sf-text font-medium mb-1">Failed to load analytics</p>
          <p className="text-sf-muted text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const dailyActivity = overview?.dailyActivity ?? [];
  const popularCourses = (overview?.popularCourses ?? []).slice(0, 10);
  const completionFunnel = overview?.completionFunnel ?? [];
  const maxSessions = Math.max(...dailyActivity.map((d) => d.session_count), 1);
  const maxEnrollments = Math.max(...popularCourses.map((c) => c.enrollments), 1);

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-sf-text">Analytics</h1>
        <p className="text-sf-muted text-[13px] mt-0.5">Platform usage and learner insights</p>
      </div>

      {/* Section 1: Activity Over Time */}
      <div className="bg-sf-card border border-sf-border rounded-2xl p-6 mb-6">
        <h2 className="text-[15px] font-semibold text-sf-text mb-4">Daily Activity — Last 30 Days</h2>
        {dailyActivity.length === 0 ? (
          <div className="flex items-center justify-center h-[200px]">
            <p className="text-sf-muted text-sm">No data yet</p>
          </div>
        ) : (
          <div>
            <div className="relative flex items-end gap-0" style={{ height: 200 }}>
              {dailyActivity.map((day, i) => {
                const heightPct = (day.session_count / maxSessions) * 100;
                const hours = (day.total_seconds / 3600).toFixed(1);
                return (
                  <div
                    key={day.date}
                    className="flex-1 min-w-0 relative flex items-end justify-center"
                    style={{ height: '100%' }}
                    onMouseEnter={() => setHoveredBar(i)}
                    onMouseLeave={() => setHoveredBar(null)}
                  >
                    {hoveredBar === i && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-10 bg-sf-elevated border border-sf-border rounded-lg px-3 py-2 shadow-lg whitespace-nowrap pointer-events-none">
                        <p className="text-sf-text text-[12px] font-medium">{day.session_count} sessions</p>
                        <p className="text-sf-muted text-[11px]">{day.unique_users} users</p>
                        <p className="text-sf-muted text-[11px]">{hours}h total</p>
                      </div>
                    )}
                    <div
                      className="w-full mx-px bg-sf-accent rounded-t transition-all duration-150"
                      style={{ height: `${Math.max(heightPct, 2)}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex mt-2">
              {dailyActivity.map((day, i) => (
                <div key={day.date} className="flex-1 min-w-0 text-center">
                  {i % 5 === 0 ? (
                    <span className="text-sf-muted text-[12px]">
                      {new Date(day.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Popular Courses */}
      <div className="bg-sf-card border border-sf-border rounded-2xl p-6 mb-6">
        <h2 className="text-[15px] font-semibold text-sf-text mb-4">Popular Courses</h2>
        {popularCourses.length === 0 ? (
          <p className="text-sf-muted text-sm">No data yet</p>
        ) : (
          <div className="space-y-3">
            {popularCourses.map((course, i) => {
              const widthPct = (course.enrollments / maxEnrollments) * 100;
              return (
                <div key={course.id} className="flex items-center gap-3">
                  <span className="text-sf-muted text-[12px] w-5 text-right flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sf-text text-[13px] font-medium truncate">{course.title}</span>
                      <span className="text-sf-muted text-[12px] flex-shrink-0 ml-3">{course.enrollments}</span>
                    </div>
                    <div className="h-2 rounded bg-sf-elevated overflow-hidden">
                      <div
                        className="h-full bg-sf-accent/20 rounded"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3: Completion Funnel */}
      <div className="bg-sf-card border border-sf-border rounded-2xl p-6 mb-6">
        <h2 className="text-[15px] font-semibold text-sf-text mb-4">Completion Funnel</h2>
        {completionFunnel.length === 0 ? (
          <p className="text-sf-muted text-sm">No data yet</p>
        ) : (
          <div className="space-y-4">
            {/* Legend */}
            <div className="flex gap-4 mb-2">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm bg-purple-500" />
                <span className="text-sf-muted text-[12px]">Enrolled</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm bg-amber-500" />
                <span className="text-sf-muted text-[12px]">Started</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm bg-green-500" />
                <span className="text-sf-muted text-[12px]">Completed</span>
              </div>
            </div>

            {completionFunnel.map((course) => {
              const enrolled = course.enrolled || 1;
              const startedPct = Math.round((course.started / enrolled) * 100);
              const completedPct = Math.round((course.completed / enrolled) * 100);
              return (
                <div key={course.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sf-text text-[13px] font-medium truncate">{course.title}</span>
                    <span className="text-sf-muted text-[12px] flex-shrink-0 ml-3">
                      {startedPct}% started / {completedPct}% completed
                    </span>
                  </div>
                  <div className="h-5 rounded bg-sf-elevated overflow-hidden flex">
                    {/* Enrolled fills the full bar as background */}
                    <div className="relative w-full flex">
                      <div className="absolute inset-0 bg-purple-500/20 rounded" />
                      <div
                        className="h-full bg-amber-500/40 rounded-l relative z-10"
                        style={{ width: `${startedPct}%` }}
                      />
                      <div
                        className="h-full bg-green-500/60 rounded-l relative z-20"
                        style={{ width: `${completedPct}%`, marginLeft: `-${completedPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex gap-4 mt-1">
                    <span className="text-purple-400 text-[11px]">{course.enrolled} enrolled</span>
                    <span className="text-amber-400 text-[11px]">{course.started} started</span>
                    <span className="text-green-400 text-[11px]">{course.completed} completed</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 4: Struggling Concepts */}
      <div className="bg-sf-card border border-sf-border rounded-2xl p-6">
        <h2 className="text-[15px] font-semibold text-sf-text mb-4">Struggling Concepts</h2>
        {struggling.length === 0 ? (
          <p className="text-sf-muted text-sm">No struggling concepts detected</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-sf-border">
                  <th className="text-left text-sf-muted text-[12px] font-medium pb-2 pr-4">Concept</th>
                  <th className="text-left text-sf-muted text-[12px] font-medium pb-2 pr-4">Course</th>
                  <th className="text-right text-sf-muted text-[12px] font-medium pb-2 pr-4">Struggling Users</th>
                  <th className="text-right text-sf-muted text-[12px] font-medium pb-2">Avg Mastery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sf-border">
                {struggling.map((concept) => {
                  const mastery = concept.avg_mastery;
                  const masteryColor =
                    mastery < 0.3
                      ? 'text-red-400'
                      : mastery < 0.6
                        ? 'text-amber-400'
                        : 'text-green-400';
                  return (
                    <tr key={concept.id}>
                      <td className="py-2.5 pr-4 text-sf-text text-[13px]">{concept.title}</td>
                      <td className="py-2.5 pr-4 text-sf-muted text-[13px]">{concept.course_title}</td>
                      <td className="py-2.5 pr-4 text-sf-text text-[13px] text-right">{concept.struggling_count}</td>
                      <td className={`py-2.5 text-[13px] text-right font-medium ${masteryColor}`}>
                        {(mastery * 100).toFixed(0)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
