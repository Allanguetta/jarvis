'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthInit } from '@/hooks/useAuthInit';

interface UserRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  imageUrl: string | null;
  createdAt: string;
  xp: number;
  level: number;
  streak: number;
  courseCount: number;
  totalStudySeconds: number;
}

export default function AdminUsersPage() {
  useAuthInit();
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const limit = 20;

  const fetchUsers = useCallback(async (s: string, p: number) => {
    setLoading(true);
    try {
      const data = await api.adminListUsers({ search: s, page: p, limit });
      setUsers(data.users);
      setTotal(data.total);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers(search, page);
  }, [fetchUsers, page]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      fetchUsers(value, 1);
    }, 300);
  };

  const startIndex = (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);
  const totalPages = Math.ceil(total / limit);

  const getInitials = (first: string | null, last: string | null) => {
    const f = first?.[0] || '';
    const l = last?.[0] || '';
    return (f + l).toUpperCase() || '?';
  };

  const formatStudyHours = (seconds: number) => {
    return (seconds / 3600).toFixed(1) + 'h';
  };

  return (
    <div className="min-h-screen bg-sf-bg relative z-10">
      <header className="border-b border-sf-border bg-sf-elevated backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sf-accent flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-sf-text">Users</h1>
              <p className="text-xs text-sf-muted">User management</p>
            </div>
          </div>
          <button
            onClick={() => router.push('/admin')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to admin
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full max-w-sm px-4 py-2.5 rounded-xl bg-sf-card border border-sf-border text-sf-text text-sm placeholder:text-sf-muted focus:outline-none focus:ring-2 focus:ring-sf-accent/40 focus:border-sf-accent/40 transition-colors"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16">
            <svg className="w-12 h-12 mx-auto mb-3 text-sf-muted/20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
            <p className="text-sf-muted text-sm">No users found</p>
          </div>
        ) : (
          <>
            <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">User</th>
                    <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Email</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Level</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">XP</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Streak</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Courses</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Study Hours</th>
                    <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3 bg-sf-elevated">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      onClick={() => router.push(`/admin/users/${user.id}`)}
                      className="hover:bg-sf-elevated/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border">
                        <div className="flex items-center gap-3">
                          {user.imageUrl ? (
                            <img
                              src={user.imageUrl}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-sf-accent/30 text-sf-accent flex items-center justify-center text-xs font-medium">
                              {getInitials(user.firstName, user.lastName)}
                            </div>
                          )}
                          <span className="font-medium">
                            {[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Unknown'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-sf-muted">
                        {user.email}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-right">
                        {user.level}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-right">
                        {user.xp.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-right">
                        {user.streak}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-right">
                        {user.courseCount}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-right">
                        {formatStudyHours(user.totalStudySeconds)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-sf-text border-t border-sf-border text-right text-sf-muted">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-sf-muted text-xs">
                Showing {startIndex}-{endIndex} of {total}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 rounded-lg bg-sf-card border border-sf-border text-sf-text text-xs hover:bg-sf-elevated disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Prev
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 rounded-lg bg-sf-card border border-sf-border text-sf-text text-xs hover:bg-sf-elevated disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
