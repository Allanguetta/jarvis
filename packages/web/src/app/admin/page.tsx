'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

interface Stats {
  totalUsers: number;
  totalCourses: number;
  activeLearners: number;
  totalStudyHours: number;
}

interface ActivityItem {
  display_name?: string;
  course_title?: string;
  session_type?: string;
  created_at: string;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsData, activityData] = await Promise.all([
          api.adminGetStats(),
          api.adminGetActivity(10),
        ]);
        setStats(statsData);
        setActivity(activityData);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard data');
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
          <p className="text-sf-text font-medium mb-1">Failed to load dashboard</p>
          <p className="text-sf-muted text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? 0,
      color: 'purple',
      bgClass: 'bg-purple-500/10',
      textClass: 'text-purple-400',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 00-3-3.87" />
          <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
      ),
    },
    {
      label: 'Total Courses',
      value: stats?.totalCourses ?? 0,
      color: 'blue',
      bgClass: 'bg-blue-500/10',
      textClass: 'text-blue-400',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
          <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
        </svg>
      ),
    },
    {
      label: 'Active Learners - 7d',
      value: stats?.activeLearners ?? 0,
      color: 'green',
      bgClass: 'bg-green-500/10',
      textClass: 'text-green-400',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
    },
    {
      label: 'Study Hours',
      value: stats?.totalStudyHours ?? 0,
      color: 'amber',
      bgClass: 'bg-amber-500/10',
      textClass: 'text-amber-400',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
  ];

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-sf-text">Dashboard</h1>
        <p className="text-sf-muted text-[13px] mt-0.5">Platform overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-sf-card border border-sf-border rounded-2xl p-5"
          >
            <div className={`w-10 h-10 rounded-xl ${card.bgClass} flex items-center justify-center mb-3`}>
              <span className={card.textClass}>{card.icon}</span>
            </div>
            <p className="text-2xl font-semibold text-sf-text">{card.value.toLocaleString()}</p>
            <p className="text-sf-muted text-[12px] mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3 mt-6">
        <button
          onClick={() => router.push('/admin/courses/create')}
          className="px-4 py-2.5 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[13px] font-medium transition-colors flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Create with AI
        </button>
        <button
          onClick={() => router.push('/admin/courses')}
          className="px-4 py-2.5 rounded-xl bg-sf-elevated hover:bg-sf-elevated/80 text-sf-text text-[13px] font-medium border border-sf-border transition-colors flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          Import JSON
        </button>
        <button
          onClick={() => router.push('/admin/users')}
          className="px-4 py-2.5 rounded-xl bg-sf-elevated hover:bg-sf-elevated/80 text-sf-text text-[13px] font-medium border border-sf-border transition-colors flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
          </svg>
          View Users
        </button>
      </div>

      {/* Recent Activity */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-sf-text mb-3">Recent Activity</h2>
        <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
          {activity.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sf-muted text-sm">No activity yet</p>
            </div>
          ) : (
            <div className="divide-y divide-sf-border">
              {activity.map((item, i) => (
                <div key={i} className="px-5 py-3.5 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sf-text text-[13px] font-medium truncate">
                      {item.display_name || 'Unknown'}
                    </p>
                    <p className="text-sf-muted text-[12px] truncate">
                      {item.course_title || 'Untitled course'}
                    </p>
                  </div>
                  {item.session_type && (
                    <span className="flex-shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-sf-elevated text-sf-secondary border border-sf-border">
                      {item.session_type}
                    </span>
                  )}
                  <span className="flex-shrink-0 text-sf-muted text-[12px]">
                    {timeAgo(item.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
