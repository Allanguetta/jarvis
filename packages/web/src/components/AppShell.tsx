'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import { useAuthInit } from '@/hooks/useAuthInit';
import SessionSidebar from './SessionSidebar';
import CanvasPanel from './canvas/CanvasPanel';
import { useCanvasStore } from '@/stores/canvasStore';
import ThemeToggle from './ThemeToggle';

const AUTH_ROUTES = ['/sign-in', '/sign-up', '/admin'];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useAuthInit();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const canvasPanelOpen = useCanvasStore((s) => s.canvasPanelOpen);

  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  if (isAuthRoute) return <>{children}</>;

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen relative z-10">
        <div className="w-8 h-8 rounded-full border-2 border-sf-accent/20 border-t-sf-accent animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    router.push('/sign-in');
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden relative z-10">
      <SessionSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Minimal top bar — only when sidebar is closed */}
        {!sidebarOpen && (
          <header className="sticky top-0 z-30 flex items-center justify-between px-5 py-3 bg-sf-bg/80 backdrop-blur-sm border-b border-sf-border">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-all">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="15" y2="12" /><line x1="3" y1="18" x2="18" y2="18" /></svg>
              </button>
              <span className="sf-display text-xl text-sf-text">StudyForge</span>
            </div>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <UserButton afterSignOutUrl="/sign-in" />
            </div>
          </header>
        )}

        <div className="flex-1 flex overflow-hidden">
          <main className={`overflow-y-auto transition-all duration-300 ${canvasPanelOpen ? 'w-[55%] hidden md:block' : 'w-full'}`}>
            {children}
          </main>
          {canvasPanelOpen && (
            <>
              <div className="hidden md:block w-[45%]"><CanvasPanel /></div>
              <div className="md:hidden fixed inset-0 z-50 bg-sf-bg"><CanvasPanel /></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
