'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthInit } from '@/hooks/useAuthInit';

interface UserDetail {
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    imageUrl: string | null;
    createdAt: string;
  };
  profile: {
    xp: number;
    level: number;
    streak_days: number;
    [key: string]: any;
  } | null;
  courses: Array<{
    id: string;
    title: string;
    total_concepts: number;
    completed_lessons: number;
    role: string;
    enrolled_at: string;
  }>;
  recentSessions: Array<{
    session_type: string;
    started_at: string;
    duration_seconds: number;
    xp_earned: number;
    course_title: string | null;
  }>;
  xpHistory: Array<{
    date: string;
    xp: number;
  }>;
}

export default function AdminUserDetailPage() {
  useAuthInit();
  const router = useRouter();
  const { userId } = useParams<{ userId: string }>();
  const [data, setData] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const fetchUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.adminGetUser(userId);
      setData(result);
    } catch (err: any) {
      setError(err.message || 'Failed to load user');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleResetProgress = async () => {
    if (!window.confirm('Are you sure you want to reset this user\'s progress? This action cannot be undone.')) return;
    setResetting(true);
    try {
      await api.adminResetUserProgress(userId);
      await fetchUser();
    } catch (err: any) {
      setError(err.message || 'Failed to reset progress');
    } finally {
      setResetting(false);
    }
  };

  const getInitials = (first: string | null, last: string | null) => {
    const f = first?.[0] || '';
    const l = last?.[0] || '';
    return (f + l).toUpperCase() || '?';
  };

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const formatStudyHours = (seconds: number) => {
    return (seconds / 3600).toFixed(1) + 'h';
  };

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-sf-bg flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-sf-bg relative z-10">
        <header className="border-b border-sf-border bg-sf-elevated backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6 py-4">
            <button
              onClick={() => router.push('/admin/users')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to users
            </button>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-16 text-center">
          <p className="text-red-400 text-sm">{error || 'User not found'}</p>
        </main>
      </div>
    );
  }

  const { user, profile, courses, recentSessions } = data;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Unknown';
  const totalStudySeconds = recentSessions.reduce((sum, s) => sum + s.duration_seconds, 0);

  return (
    <div className="min-h-screen bg-sf-bg relative z-10">
      <header className="border-b border-sf-border bg-sf-elevated backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <button
            onClick={() => router.push('/admin/users')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to users
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* User header */}
        <div className="flex items-center gap-4">
          {user.imageUrl ? (
            <img src={user.imageUrl} alt="" className="w-12 h-12 rounded-full object-cover" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-sf-accent/30 text-sf-accent flex items-center justify-center text-sm font-medium">
              {getInitials(user.firstName, user.lastName)}
            </div>
          )}
          <div>
            <h1 className="text-xl font-semibold text-sf-text">{fullName}</h1>
            <p className="text-sm text-sf-muted">{user.email}</p>
            <p className="text-xs text-sf-muted mt-0.5">
              Joined {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'XP', value: (profile?.xp ?? 0).toLocaleString() },
            { label: 'Level', value: profile?.level ?? 0 },
            { label: 'Streak', value: `${profile?.streak_days ?? 0} days` },
            { label: 'Total Study Hours', value: formatStudyHours(totalStudySeconds) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-sf-card border border-sf-border rounded-2xl p-4"
            >
              <p className="text-[11px] font-semibold text-sf-muted uppercase tracking-wider mb-1">
                {stat.label}
              </p>
              <p className="text-xl font-semibold text-sf-text">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Enrolled Courses */}
        <div>
          <h2 className="text-lg font-semibold text-sf-text mb-3">Enrolled Courses</h2>
          {courses.length === 0 ? (
            <p className="text-sf-muted text-sm py-6 text-center">No courses enrolled</p>
          ) : (
            <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Title</th>
                    <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Role</th>
                    <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Progress</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Enrolled</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => {
                    const pct = course.total_concepts > 0
                      ? Math.round((course.completed_lessons / course.total_concepts) * 100)
                      : 0;
                    return (
                      <tr key={course.id} className="hover:bg-sf-elevated/50 transition-colors">
                        <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border font-medium">
                          {course.title}
                        </td>
                        <td className="px-4 py-3 text-[13px] border-t border-sf-border">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            course.role === 'owner'
                              ? 'bg-purple-500/15 text-purple-400'
                              : 'bg-blue-500/15 text-blue-400'
                          }`}>
                            {course.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-1.5 rounded-full bg-sf-border overflow-hidden max-w-[120px]">
                              <div
                                className="h-full rounded-full bg-purple-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs text-sf-muted whitespace-nowrap">
                              {course.completed_lessons}/{course.total_concepts}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-sf-muted border-t border-sf-border text-right">
                          {new Date(course.enrolled_at).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Sessions */}
        <div>
          <h2 className="text-lg font-semibold text-sf-text mb-3">Recent Sessions</h2>
          {recentSessions.length === 0 ? (
            <p className="text-sf-muted text-sm py-6 text-center">No sessions recorded</p>
          ) : (
            <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden divide-y divide-sf-border">
              {recentSessions.slice(0, 20).map((session, i) => (
                <div
                  key={i}
                  className="px-4 py-3 flex items-center justify-between hover:bg-sf-elevated/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      session.session_type === 'lesson'
                        ? 'bg-blue-500/15 text-blue-400'
                        : session.session_type === 'quiz'
                        ? 'bg-yellow-500/15 text-yellow-400'
                        : session.session_type === 'review'
                        ? 'bg-green-500/15 text-green-400'
                        : 'bg-sf-elevated text-sf-muted'
                    }`}>
                      {session.session_type}
                    </span>
                    <span className="text-[13px] text-sf-text">
                      {session.course_title || 'General'}
                    </span>
                  </div>
                  <div className="flex items-center gap-5 text-[13px]">
                    <span className="text-sf-muted">{formatDuration(session.duration_seconds)}</span>
                    <span className="text-purple-400 font-medium min-w-[50px] text-right">
                      +{session.xp_earned} XP
                    </span>
                    <span className="text-sf-muted text-xs min-w-[70px] text-right">
                      {formatTimeAgo(session.started_at)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Danger zone */}
        <div className="border border-red-500/20 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-red-400 mb-2">Danger Zone</h2>
          <p className="text-sm text-sf-muted mb-4">
            Reset all progress for this user. This will clear their XP, level, streak, and lesson completions. This action cannot be undone.
          </p>
          <button
            onClick={handleResetProgress}
            disabled={resetting}
            className="px-4 py-2 rounded-lg bg-red-600/20 text-red-400 text-sm font-medium hover:bg-red-600/30 disabled:opacity-50 transition-colors"
          >
            {resetting ? (
              <span className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                Resetting...
              </span>
            ) : 'Reset Progress'}
          </button>
        </div>
      </main>
    </div>
  );
}
