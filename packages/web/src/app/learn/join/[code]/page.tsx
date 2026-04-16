'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthInit } from '@/hooks/useAuthInit';
import { api } from '@/lib/api';

export default function JoinCoursePage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const params = useParams();
  const router = useRouter();
  const code = params.code as string;

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [courseName, setCourseName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !code) return;

    api.joinCourse(code)
      .then((course) => {
        setCourseName(course.title);
        setStatus('success');
        // Redirect to course after short delay
        setTimeout(() => router.push(`/learn/${course.id}`), 2000);
      })
      .catch((err) => {
        setError(err.message || 'Failed to join course');
        setStatus('error');
      });
  }, [isLoaded, isSignedIn, code]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="max-w-md w-full p-8 text-center">
        {status === 'loading' && (
          <>
            <div className="w-12 h-12 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-sf-muted">Joining course...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-sf-text mb-2">Enrolled!</h1>
            <p className="text-sm text-sf-muted mb-1">You've joined <span className="text-sf-accent font-medium">{courseName}</span></p>
            <p className="text-xs text-sf-muted/50">Redirecting to course...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-red-400">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-sf-text mb-2">Couldn't Join</h1>
            <p className="text-sm text-sf-muted mb-4">{error}</p>
            <button
              onClick={() => router.push('/learn')}
              className="px-6 py-2.5 bg-sf-elevated border border-sf-border text-sf-text text-sm rounded-xl hover:bg-sf-card transition-colors"
            >
              Back to Courses
            </button>
          </>
        )}
      </div>
    </div>
  );
}
