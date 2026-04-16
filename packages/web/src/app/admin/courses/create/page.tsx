'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthInit } from '@/hooks/useAuthInit';

export default function AdminCreateCoursePage() {
  useAuthInit();
  const router = useRouter();

  // Form state
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('beginner');
  const [goals, setGoals] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generation tracking state
  const [courseId, setCourseId] = useState<string | null>(null);
  const [genStatus, setGenStatus] = useState<string | null>(null);
  const [sectionCount, setSectionCount] = useState(0);
  const [lessonCount, setLessonCount] = useState(0);
  const [statusText, setStatusText] = useState('Initializing course generation...');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const pollStatus = useCallback(
    (id: string) => {
      pollRef.current = setInterval(async () => {
        try {
          const status = await api.adminGetCourseStatus(id);
          setGenStatus(status.status);
          setSectionCount(status.section_count);
          setLessonCount(status.lesson_count);

          if (status.status === 'generating') {
            setStatusText(
              `Generating... ${status.section_count} sections, ${status.lesson_count} lessons so far`
            );
          } else if (status.status === 'active') {
            setStatusText('Course generated successfully!');
            if (pollRef.current) clearInterval(pollRef.current);
          } else if (status.status === 'archived') {
            setStatusText('Course generation failed.');
            setError('Generation failed. The course was archived.');
            if (pollRef.current) clearInterval(pollRef.current);
          }
        } catch {
          // keep polling on transient errors
        }
      }, 3000);
    },
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setSubmitting(true);
    setError(null);
    setGenStatus(null);

    try {
      const result = await api.adminGenerateCourse({
        topic: topic.trim(),
        level,
        goals: goals.trim(),
      });
      setCourseId(result.courseId);
      setGenStatus(result.status);
      setStatusText('Course generation started...');
      pollStatus(result.courseId);
    } catch (err: any) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const isGenerating = genStatus === 'generating';
  const isComplete = genStatus === 'active';
  const isFailed = genStatus === 'archived';

  return (
    <div>
      {/* Back link */}
      <button
        onClick={() => router.push('/admin/courses')}
        className="flex items-center gap-2 text-[13px] text-sf-muted hover:text-sf-text transition-colors mb-6"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back to Courses
      </button>

      <h1 className="text-xl font-semibold text-sf-text mb-6">Create Course with AI</h1>

      {/* Error message */}
      {error && (
        <div className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-[13px] flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 ml-3 flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>
      )}

      {/* Form - hidden once generation starts */}
      {!courseId && (
        <form onSubmit={handleSubmit} className="max-w-xl space-y-5">
          {/* Topic */}
          <div>
            <label className="text-[13px] font-medium text-sf-text mb-1.5 block">
              Topic
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Introduction to Machine Learning"
              required
              className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-3 text-[14px] text-sf-text placeholder:text-sf-muted/50 outline-none focus:border-sf-accent/40 transition-colors"
            />
          </div>

          {/* Level */}
          <div>
            <label className="text-[13px] font-medium text-sf-text mb-1.5 block">
              Level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-3 text-[14px] text-sf-text outline-none focus:border-sf-accent/40 transition-colors appearance-none"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          {/* Goals */}
          <div>
            <label className="text-[13px] font-medium text-sf-text mb-1.5 block">
              Learning Goals
            </label>
            <textarea
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="What should students learn?"
              rows={4}
              className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-3 text-[14px] text-sf-text placeholder:text-sf-muted/50 outline-none focus:border-sf-accent/40 transition-colors resize-none"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !topic.trim()}
            className="px-6 py-3 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating...
              </span>
            ) : (
              'Generate Course'
            )}
          </button>
        </form>
      )}

      {/* Progress Panel */}
      {courseId && (
        <div className="max-w-xl bg-sf-card border border-sf-border rounded-2xl p-6">
          <div className="flex items-start gap-4">
            {/* Spinner or check */}
            {isGenerating && (
              <div className="w-10 h-10 rounded-xl bg-sf-accent/10 flex items-center justify-center flex-shrink-0">
                <div className="w-5 h-5 border-2 border-sf-accent/30 border-t-sf-accent rounded-full animate-spin" />
              </div>
            )}
            {isComplete && (
              <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center flex-shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-400">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
            )}
            {isFailed && (
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M15 9l-6 6M9 9l6 6" />
                </svg>
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-semibold text-sf-text mb-1">
                {isComplete ? 'Course Ready' : isFailed ? 'Generation Failed' : 'Generating Course'}
              </h3>
              <p className="text-[13px] text-sf-secondary mb-4">{statusText}</p>

              {/* Counters */}
              {(isGenerating || isComplete) && (
                <div className="flex gap-6 mb-4">
                  <div>
                    <p className="text-[22px] font-bold text-sf-text">{sectionCount}</p>
                    <p className="text-[11px] text-sf-muted uppercase tracking-wider">Sections</p>
                  </div>
                  <div>
                    <p className="text-[22px] font-bold text-sf-text">{lessonCount}</p>
                    <p className="text-[11px] text-sf-muted uppercase tracking-wider">Lessons</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              {isComplete && (
                <button
                  onClick={() => router.push(`/admin/courses/${courseId}`)}
                  className="px-5 py-2.5 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[13px] font-medium transition-colors"
                >
                  View Course
                </button>
              )}
              {isFailed && (
                <button
                  onClick={() => {
                    setCourseId(null);
                    setGenStatus(null);
                    setSubmitting(false);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-sf-elevated hover:bg-sf-surface text-sf-secondary text-[13px] font-medium transition-colors"
                >
                  Try Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
