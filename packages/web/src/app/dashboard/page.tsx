'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthInit } from '@/hooks/useAuthInit';
import { api } from '@/lib/api';
import { xpForLevel } from '@jarvis/shared';

interface StatsData {
  profile: {
    xp: number;
    level: number;
    streak_days: number;
    longest_streak: number;
    daily_goal_minutes: number;
  };
  courses: {
    total: string;
    active: string;
    completed: string;
  };
  sessions: {
    total_sessions: string;
    total_seconds: string;
    total_questions: string;
    total_correct: string;
  };
  weeklyHeatmap: Array<{
    day: string;
    seconds: string;
  }>;
}

interface CourseData {
  id: string;
  title: string;
  status: string;
  total_concepts: number;
  completed_concepts: number;
  updated_at: string;
}

const courseColors = ['from-sf-accent to-amber-600', 'from-sf-teal to-emerald-500', 'from-purple-500 to-blue-500', 'from-sf-coral to-orange-500'];

export default function DashboardPage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const router = useRouter();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [activeCourses, setActiveCourses] = useState<CourseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const timeout = setTimeout(() => {
      setLoading(false);
      setError(true);
    }, 8000);

    Promise.all([
      api.getProgressStats().catch(() => null),
      api.listCourses().catch(() => []),
    ]).then(([statsData, coursesData]) => {
      clearTimeout(timeout);
      if (statsData) setStats(statsData as StatsData);
      const courses = (Array.isArray(coursesData) ? coursesData : []) as CourseData[];
      setActiveCourses(courses.filter((c) => c.status === 'active' || c.status === 'generating'));
    }).catch(() => {
      clearTimeout(timeout);
      setError(true);
    }).finally(() => setLoading(false));

    return () => clearTimeout(timeout);
  }, [isLoaded, isSignedIn]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-full py-20">
        <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-full py-20 gap-4">
        <div className="w-12 h-12 rounded-full bg-sf-error/10 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-error">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-sf-text mb-1">Could not load dashboard</p>
          <p className="text-xs text-sf-muted">The server may be unavailable. Check that the backend is running.</p>
        </div>
        <button
          onClick={() => { setError(false); setLoading(true); setStats(null); }}
          className="text-xs text-sf-accent hover:text-sf-accent/80 transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  const { profile, courses, sessions, weeklyHeatmap } = stats;
  const currentLevelXP = xpForLevel(profile.level);
  const nextLevelXP = xpForLevel(profile.level + 1);
  const xpProgress = nextLevelXP > currentLevelXP
    ? ((profile.xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100
    : 100;

  const totalQuestions = parseInt(sessions.total_questions) || 0;
  const totalCorrect = parseInt(sessions.total_correct) || 0;
  const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  // Build 7-day heatmap
  const today = new Date();
  const days: Array<{ label: string; seconds: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const match = weeklyHeatmap.find((h) => h.day.startsWith(dateStr));
    days.push({
      label: d.toLocaleDateString('en', { weekday: 'short' }),
      seconds: match ? parseInt(match.seconds) : 0,
    });
  }
  const maxSeconds = Math.max(...days.map((d) => d.seconds), 1);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-bold text-sf-text mb-1">Dashboard</h1>
        <p className="text-sm text-sf-muted">Your learning progress at a glance</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {/* Streak */}
        <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">🔥</span>
            <p className="sf-label text-sf-coral">STREAK</p>
          </div>
          <p className="text-2xl font-bold text-sf-text">{profile.streak_days}</p>
          <p className="text-[10px] text-sf-muted">days • best: {profile.longest_streak}</p>
        </div>

        {/* XP */}
        <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">⚡</span>
            <p className="sf-label text-sf-accent">TOTAL XP</p>
          </div>
          <p className="text-2xl font-bold text-sf-text">{profile.xp.toLocaleString()}</p>
          <p className="text-[10px] text-sf-muted">lifetime earned</p>
        </div>

        {/* Courses */}
        <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-purple-400">
              <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
            </svg>
            <p className="sf-label text-purple-400">COURSES</p>
          </div>
          <p className="text-2xl font-bold text-sf-text">{courses.active}</p>
          <p className="text-[10px] text-sf-muted">in progress • {courses.completed} done</p>
        </div>

        {/* Lessons */}
        <div className="bg-sf-card border border-sf-border-sub rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-teal">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            <p className="sf-label text-sf-teal">ACCURACY</p>
          </div>
          <p className="text-2xl font-bold text-sf-text">{accuracy}%</p>
          <p className="text-[10px] text-sf-muted">{totalCorrect}/{totalQuestions} correct</p>
        </div>
      </div>

      {/* Level progress */}
      <div className="bg-sf-card border border-sf-border-sub rounded-xl p-5 mb-8">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sf-accent to-amber-600 flex items-center justify-center">
              <span className="text-sf-bg text-sm font-bold">{profile.level}</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-sf-text">Level {profile.level}</p>
              <p className="text-[11px] text-sf-muted">{profile.xp - currentLevelXP} / {nextLevelXP - currentLevelXP} XP to next level</p>
            </div>
          </div>
        </div>
        <div className="h-2 bg-sf-elevated rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sf-accent to-amber-500 rounded-full transition-all duration-700"
            style={{ width: `${Math.min(xpProgress, 100)}%` }}
          />
        </div>
      </div>

      {/* Active courses */}
      {activeCourses.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="sf-label text-sf-muted">ACTIVE COURSES</h3>
            <button
              onClick={() => router.push('/learn')}
              className="text-[11px] text-sf-accent hover:text-sf-accent/80 transition-colors"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {activeCourses.map((course, i) => {
              const progress = course.total_concepts > 0
                ? Math.round((course.completed_concepts / course.total_concepts) * 100)
                : 0;
              const colorGradient = courseColors[i % courseColors.length];
              const isGenerating = course.status === 'generating';

              return (
                <button
                  key={course.id}
                  onClick={() => router.push(`/learn/${course.id}`)}
                  className="w-full bg-sf-card border border-sf-border-sub rounded-xl p-4 text-left hover:bg-sf-elevated transition-all group"
                >
                  <div className="flex items-center gap-4">
                    {/* Color indicator */}
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorGradient} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                      {isGenerating ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <span className="text-white text-sm font-bold">{progress}%</span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-sf-text truncate group-hover:text-white transition-colors">
                        {course.title}
                      </p>
                      <div className="flex items-center gap-3 mt-0.5">
                        {isGenerating ? (
                          <span className="sf-label text-sf-accent">GENERATING...</span>
                        ) : (
                          <>
                            <span className="text-[11px] text-sf-muted">
                              {course.completed_concepts} / {course.total_concepts} lessons
                            </span>
                            <span className="text-[11px] text-sf-muted/40">
                              Updated {new Date(course.updated_at).toLocaleDateString()}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Progress bar */}
                      {!isGenerating && course.total_concepts > 0 && (
                        <div className="h-1.5 bg-sf-elevated rounded-full overflow-hidden mt-2">
                          <div
                            className={`h-full bg-gradient-to-r ${colorGradient} rounded-full transition-all duration-700`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                      {isGenerating && (
                        <div className="h-1.5 bg-sf-elevated rounded-full overflow-hidden mt-2">
                          <div className="h-full bg-gradient-to-r from-sf-accent to-amber-400 rounded-full w-2/3 shimmer" />
                        </div>
                      )}
                    </div>

                    {/* Arrow */}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-muted/20 group-hover:text-sf-muted/50 transition-colors flex-shrink-0">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Weekly activity */}
      <div className="bg-sf-card border border-sf-border-sub rounded-xl p-5 mb-8">
        <h3 className="sf-label text-sf-muted mb-4">WEEKLY ACTIVITY</h3>
        <div className="flex items-end gap-2" style={{ height: '96px' }}>
          {days.map((day, i) => {
            const BAR_MAX_PX = 72;
            const barHeight = day.seconds > 0 ? Math.max(6, (day.seconds / maxSeconds) * BAR_MAX_PX) : 3;
            const mins = Math.round(day.seconds / 60);
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                <span className="text-[9px] text-sf-muted/40 leading-none">{mins > 0 ? `${mins}m` : ''}</span>
                <div
                  className={`w-full max-w-[32px] rounded-t-lg transition-all duration-500 ${
                    day.seconds > 0
                      ? 'bg-gradient-to-t from-purple-600 to-blue-500'
                      : 'bg-sf-elevated'
                  }`}
                  style={{ height: `${barHeight}px` }}
                />
                <span className="text-[10px] text-sf-muted/50 leading-none">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Study sessions count */}
      <div className="bg-sf-card border border-sf-border-sub rounded-xl p-5">
        <h3 className="sf-label text-sf-muted mb-3">STUDY STATS</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xl font-bold text-sf-text">{parseInt(sessions.total_sessions)}</p>
            <p className="text-[11px] text-sf-muted">study sessions</p>
          </div>
          <div>
            <p className="text-xl font-bold text-sf-text">{Math.round(parseInt(sessions.total_seconds) / 3600)}h</p>
            <p className="text-[11px] text-sf-muted">total time</p>
          </div>
          <div>
            <p className="text-xl font-bold text-sf-text">{parseInt(courses.total)}</p>
            <p className="text-[11px] text-sf-muted">courses created</p>
          </div>
        </div>
      </div>
    </div>
  );
}
