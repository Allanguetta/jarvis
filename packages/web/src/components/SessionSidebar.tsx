'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import { useSessionStore } from '@/stores/sessionStore';
import { useChatStore } from '@/stores/chatStore';
import { api } from '@/lib/api';
import ThemeToggle from './ThemeToggle';

interface SessionSidebarProps {
  open: boolean;
  onClose: () => void;
}

const navItems = [
  { path: '/', exact: true, title: 'Home', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg> },
  { path: '/learn', title: 'Courses', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" /></svg> },
  { path: '/explore', title: 'Explore', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg> },
  { path: '/review', title: 'Recall', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 2a7 7 0 017 7c0 3-2 5-4 6.5V17H9v-1.5C7 14 5 12 5 9a7 7 0 017-7z" /><path d="M9 21h6" /></svg> },
  { path: '/exercises', title: 'Exercises', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg> },
  { path: '/chat', title: 'Chat', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg> },
];

export default function SessionSidebar({ open, onClose }: SessionSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { sessions, fetchSessions, deleteSession, setActiveSession } = useSessionStore();
  const { clearChat } = useChatStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [streak, setStreak] = useState(0);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);
  useEffect(() => {
    api.getProgressStats().then((data: any) => {
      if (data?.profile?.streak_days != null) setStreak(data.profile.streak_days);
    }).catch(() => {});
  }, []);

  const handleNewChat = () => { clearChat(); setActiveSession(null); router.push('/chat'); };
  const handleSelectSession = (id: string) => { setActiveSession(id); router.push(`/chat/${id}`); };
  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteSession(id);
    if (pathname === `/chat/${id}`) { clearChat(); router.push('/chat'); }
  };

  const isChatRoute = pathname === '/chat' || pathname.startsWith('/chat/');

  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const filtered = searchQuery
    ? sessions.filter((s) => (s.title || '').toLowerCase().includes(searchQuery.toLowerCase()))
    : sessions;

  const groups: Array<{ label: string; items: typeof sessions }> = [];
  const t = filtered.filter((s) => new Date(s.updated_at || s.created_at).toDateString() === today);
  const y = filtered.filter((s) => new Date(s.updated_at || s.created_at).toDateString() === yesterday);
  const o = filtered.filter((s) => { const d = new Date(s.updated_at || s.created_at).toDateString(); return d !== today && d !== yesterday; });
  if (t.length) groups.push({ label: 'Today', items: t });
  if (y.length) groups.push({ label: 'Yesterday', items: y });
  if (o.length) groups.push({ label: 'Earlier', items: o });

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/10 z-30 lg:hidden" onClick={onClose} />

      <aside className="w-[260px] flex-shrink-0 h-full flex flex-col bg-sf-surface border-r border-sf-border fixed left-0 top-0 bottom-0 z-40 lg:relative">
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4">
          <button onClick={() => router.push('/')} className="group">
            <span className="sf-display text-[22px] text-sf-text group-hover:text-sf-accent transition-colors">StudyForge</span>
          </button>
          <button onClick={onClose} className="p-1.5 rounded-lg text-sf-muted/40 hover:text-sf-muted hover:bg-sf-elevated transition-all">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 19l-7-7 7-7" /></svg>
          </button>
        </div>

        {/* New Chat */}
        <div className="px-3 pb-2">
          <button onClick={() => router.push('/learn?create=true')} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-sf-accent text-white text-[13px] font-medium hover:bg-sf-accent/90 transition-all shadow-sm shadow-sf-accent/15">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Create Course
          </button>
        </div>

        {/* Nav */}
        <nav className="px-3 pb-2">
          {navItems.map((item) => {
            const active = item.exact ? pathname === item.path : pathname.startsWith(item.path.split('?')[0]);
            return (
              <button
                key={item.title}
                onClick={() => router.push(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all mb-0.5 ${
                  active
                    ? 'text-sf-accent bg-sf-accent-light'
                    : 'text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'
                }`}
              >
                <span className={active ? 'text-sf-accent' : ''}>{item.icon}</span>
                {item.title}
              </button>
            );
          })}
        </nav>

        {/* Streak */}
        {streak > 0 && (
          <div className="mx-3 mb-2 px-3 py-2.5 rounded-xl bg-sf-accent/[0.06] border border-sf-accent/10">
            <div className="flex items-center gap-2">
              <span className="text-base">🔥</span>
              <div className="flex-1">
                <p className="text-[12px] font-semibold text-sf-text">{streak} day streak</p>
                <p className="text-[10px] text-sf-muted">Keep it going!</p>
              </div>
            </div>
          </div>
        )}

        <div className="h-px bg-sf-border mx-4" />

        {/* Search — only on chat routes */}
        {isChatRoute && sessions.length > 3 && (
          <div className="px-3 py-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sf-bg border border-sf-border">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sf-muted"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search chats..." className="bg-transparent text-[12px] text-sf-text placeholder:text-sf-muted/50 outline-none w-full" />
            </div>
          </div>
        )}

        {/* Chat History — only on chat routes */}
        <div className={`flex-1 overflow-y-auto px-2 pb-3 ${!isChatRoute ? 'hidden' : ''}`}>
          {groups.map(({ label, items }) => (
            <div key={label} className="mt-3 first:mt-1">
              <p className="sf-label px-2 py-1">{label}</p>
              <div className="space-y-px">
                {items.map((session) => {
                  const isActive = pathname === `/chat/${session.id}`;
                  return (
                    <button key={session.id} onClick={() => handleSelectSession(session.id)}
                      className={`w-full group flex items-center gap-2 px-3 py-[7px] rounded-lg text-left transition-all ${
                        isActive ? 'bg-sf-accent-light text-sf-accent' : 'text-sf-secondary hover:bg-sf-elevated hover:text-sf-text'
                      }`}>
                      <span className="flex-1 truncate text-[13px]">{session.title || 'New Chat'}</span>
                      <span onClick={(e) => handleDelete(e, session.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-sf-border transition-all text-sf-muted/40 hover:text-sf-coral">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-[12px] text-sf-muted">{searchQuery ? `No results` : 'No conversations yet'}</p>
            </div>
          )}
        </div>

        {/* Footer: User + Theme Toggle */}
        <div className="px-4 py-3 border-t border-sf-border flex items-center justify-between">
          <UserButton afterSignOutUrl="/sign-in" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {sessions.length > 0 && <p className="sf-label">{sessions.length} chat{sessions.length !== 1 ? 's' : ''}</p>}
          </div>
        </div>
      </aside>
    </>
  );
}
