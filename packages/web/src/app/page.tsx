'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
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
  weeklyHeatmap: Array<{ day: string; seconds: string }>;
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

const quickActions = [
  { label: 'Create a Course', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14M5 12h14" /></svg>), href: '/learn?create=true', color: 'text-sf-accent border-sf-accent/20 hover:bg-sf-accent/5' },
  { label: 'Explore Courses', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>), href: '/explore', color: 'text-amber-400 border-amber-400/20 hover:bg-amber-400/5' },
  { label: 'Recall Practice', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2a7 7 0 017 7c0 3-2 5-4 6.5V17H9v-1.5C7 14 5 12 5 9a7 7 0 017-7z" /><path d="M9 21h6" /></svg>), href: '/review', color: 'text-sf-teal border-sf-teal/20 hover:bg-sf-teal/5' },
  { label: 'Exercises', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" /></svg>), href: '/exercises', color: 'text-purple-400 border-purple-400/20 hover:bg-purple-400/5' },
  { label: 'Ask AI', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>), href: '/chat', color: 'text-blue-400 border-blue-400/20 hover:bg-blue-400/5' },
  { label: 'Knowledge Cards', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>), href: '/knowledge-cards', color: 'text-emerald-400 border-emerald-400/20 hover:bg-emerald-400/5' },
];

export default function HomePage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const router = useRouter();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [activeCourses, setActiveCourses] = useState<CourseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const timeout = setTimeout(() => { setLoading(false); setError(true); }, 8000);

    Promise.all([
      api.getProgressStats().catch(() => null),
      api.listCourses().catch(() => []),
    ]).then(([statsData, coursesData]) => {
      clearTimeout(timeout);
      if (statsData) setStats(statsData as StatsData);
      const courses = (Array.isArray(coursesData) ? coursesData : []) as CourseData[];
      setActiveCourses(courses.filter((c) => c.status === 'active' || c.status === 'generating').slice(0, 3));
    }).catch(() => {
      clearTimeout(timeout);
      setError(true);
    }).finally(() => setLoading(false));

    return () => clearTimeout(timeout);
  }, [isLoaded, isSignedIn]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-full py-20">
        <div className="w-10 h-10 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-full py-20 gap-4">
        <div className="w-12 h-12 rounded-full bg-sf-coral/10 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-coral">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <p className="text-sm font-medium text-sf-text">Could not load home</p>
        <p className="text-xs text-sf-muted">Check that the backend is running.</p>
        <button onClick={() => { setError(false); setLoading(true); setStats(null); }} className="text-xs text-sf-accent hover:text-sf-accent/80 transition-colors">Try again</button>
      </div>
    );
  }

  const { profile, courses, sessions, weeklyHeatmap } = stats;
  const currentLevelXP = xpForLevel(profile.level);
  const nextLevelXP = xpForLevel(profile.level + 1);
  const xpProgress = nextLevelXP > currentLevelXP ? ((profile.xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100 : 100;

  // Weekly activity chart data
  const today = new Date();
  const days: Array<{ label: string; seconds: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const match = weeklyHeatmap.find((h) => h.day.startsWith(dateStr));
    days.push({ label: d.toLocaleDateString('en', { weekday: 'short' }), seconds: match ? parseInt(match.seconds) : 0 });
  }
  const maxSeconds = Math.max(...days.map((d) => d.seconds), 1);

  const hasNoCourses = parseInt(courses.total) === 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Welcome header + stat chips */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-xl font-bold text-sf-text mb-3">Welcome back</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Streak */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-sf-card border border-sf-border-sub rounded-lg">
            <span className="text-sm">🔥</span>
            <span className="text-[13px] font-semibold text-sf-text">{profile.streak_days}</span>
            <span className="text-[11px] text-sf-muted">day streak</span>
          </div>
          {/* XP */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-sf-card border border-sf-border-sub rounded-lg">
            <span className="text-sm">⚡</span>
            <span className="text-[13px] font-semibold text-sf-text">{profile.xp.toLocaleString()}</span>
            <span className="text-[11px] text-sf-muted">XP</span>
          </div>
          {/* Level */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-sf-card border border-sf-border-sub rounded-lg">
            <div className="w-5 h-5 rounded-md bg-gradient-to-br from-sf-accent to-amber-600 flex items-center justify-center">
              <span className="text-white text-[9px] font-bold">{profile.level}</span>
            </div>
            <div className="w-16 h-1.5 bg-sf-elevated rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-sf-accent to-amber-500 rounded-full" style={{ width: `${Math.min(xpProgress, 100)}%` }} />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Empty state — new user */}
      {hasNoCourses && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8">
          <div className="bg-gradient-to-br from-sf-accent/5 to-purple-500/5 border border-sf-accent/15 rounded-2xl p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sf-accent to-amber-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-sf-accent/20">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-white">
                <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-sf-text mb-2">Start Your Learning Journey</h2>
            <p className="text-[13px] text-sf-secondary max-w-sm mx-auto mb-5 leading-relaxed">
              Create your first AI-powered course. Pick any topic and we'll build a personalized curriculum just for you.
            </p>
            <button
              onClick={() => router.push('/learn?create=true')}
              className="px-6 py-3 bg-gradient-to-r from-sf-accent to-amber-600 text-white text-sm font-semibold rounded-xl hover:from-sf-accent/90 hover:to-amber-500 transition-all shadow-md shadow-sf-accent/20"
            >
              Create Your First Course
            </button>
          </div>
        </motion.div>
      )}

      {/* Continue Learning */}
      {activeCourses.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="sf-label text-sf-muted">CONTINUE LEARNING</h3>
            <button onClick={() => router.push('/learn')} className="text-[11px] text-sf-accent hover:text-sf-accent/80 transition-colors">
              All courses
            </button>
          </div>
          <div className="space-y-3">
            {activeCourses.map((course, i) => {
              const progress = course.total_concepts > 0 ? Math.round((course.completed_concepts / course.total_concepts) * 100) : 0;
              const colorGradient = courseColors[i % courseColors.length];
              const isGenerating = course.status === 'generating';

              return (
                <button
                  key={course.id}
                  onClick={() => router.push(`/learn/${course.id}`)}
                  className="w-full bg-sf-card border border-sf-border-sub rounded-xl p-4 text-left hover:bg-sf-elevated transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorGradient} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                      {isGenerating ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <span className="text-white text-sm font-bold">{progress}%</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-sf-text truncate group-hover:text-sf-accent transition-colors">{course.title}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        {isGenerating ? (
                          <span className="sf-label text-sf-accent">GENERATING...</span>
                        ) : (
                          <span className="text-[11px] text-sf-muted">{course.completed_concepts} / {course.total_concepts} lessons</span>
                        )}
                      </div>
                      {!isGenerating && course.total_concepts > 0 && (
                        <div className="h-1.5 bg-sf-elevated rounded-full overflow-hidden mt-2">
                          <div className={`h-full bg-gradient-to-r ${colorGradient} rounded-full transition-all duration-700`} style={{ width: `${progress}%` }} />
                        </div>
                      )}
                      {isGenerating && (
                        <div className="h-1.5 bg-sf-elevated rounded-full overflow-hidden mt-2">
                          <div className="h-full bg-gradient-to-r from-sf-accent to-amber-400 rounded-full w-2/3 shimmer" />
                        </div>
                      )}
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-muted/20 group-hover:text-sf-muted/50 transition-colors flex-shrink-0">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Quick Actions */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-8">
        <h3 className="sf-label text-sf-muted mb-4">QUICK ACTIONS</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => router.push(action.href)}
              className={`flex items-center gap-3 px-4 py-3.5 bg-sf-card border rounded-xl text-left transition-all ${action.color}`}
            >
              <span className="flex-shrink-0">{action.icon}</span>
              <span className="text-[13px] font-medium">{action.label}</span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Weekly Activity */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mb-8">
        <div className="bg-sf-card border border-sf-border-sub rounded-xl p-5">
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
                    className={`w-full max-w-[32px] rounded-t-lg transition-all duration-500 ${day.seconds > 0 ? 'bg-gradient-to-t from-purple-600 to-blue-500' : 'bg-sf-elevated'}`}
                    style={{ height: `${barHeight}px` }}
                  />
                  <span className="text-[10px] text-sf-muted/50 leading-none">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Study Stats */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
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
      </motion.div>
    </div>
  );
}
