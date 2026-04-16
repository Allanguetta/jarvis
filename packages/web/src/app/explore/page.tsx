'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

interface ExploreCourse {
  id: string;
  title: string;
  description: string;
  experience_level: string;
  cover_color: string;
  enrollment_count: number;
  total_concepts: number;
  creator_name: string;
  is_enrolled: boolean;
  created_at: string;
}

const coverColorMap: Record<string, string> = {
  gold: 'bg-amber-500',
  blue: 'bg-blue-500',
  red: 'bg-rose-500',
  green: 'bg-emerald-500',
  purple: 'bg-purple-500',
};

const levelBadge: Record<string, { bg: string; text: string }> = {
  beginner: { bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  intermediate: { bg: 'bg-amber-500/10', text: 'text-amber-400' },
  advanced: { bg: 'bg-rose-500/10', text: 'text-rose-400' },
};

const levels = ['all', 'beginner', 'intermediate', 'advanced'] as const;
const sorts = ['popular', 'newest'] as const;

const PAGE_SIZE = 12;

export default function ExplorePage() {
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [level, setLevel] = useState<string>('all');
  const [sort, setSort] = useState<string>('popular');
  const [page, setPage] = useState(1);

  const [courses, setCourses] = useState<ExploreCourse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [level, sort]);

  // Fetch courses
  useEffect(() => {
    let cancelled = false;
    async function fetch() {
      setLoading(true);
      try {
        const res = await api.exploreCourses({
          q: debouncedQuery || undefined,
          level: level === 'all' ? undefined : level,
          sort,
          page,
        });
        if (cancelled) return;
        if (page === 1) {
          setCourses(res.courses);
        } else {
          setCourses((prev) => [...prev, ...res.courses]);
        }
        setTotal(res.total);
      } catch (err) {
        console.error('Failed to fetch courses:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetch();
    return () => { cancelled = true; };
  }, [debouncedQuery, level, sort, page]);

  const handleEnroll = useCallback(async (courseId: string) => {
    setEnrollingId(courseId);
    try {
      await api.enrollInCourse(courseId);
      router.push(`/learn/${courseId}`);
    } catch (err) {
      console.error('Failed to enroll:', err);
      setEnrollingId(null);
    }
  }, [router]);

  const accentBar = (color: string) =>
    coverColorMap[color] || 'bg-sf-accent';

  const badge = (lvl: string) =>
    levelBadge[lvl] || { bg: 'bg-sf-accent/10', text: 'text-sf-accent' };

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto">
      {/* Header */}
      <h1 className="text-2xl font-bold text-sf-text">Explore Courses</h1>
      <p className="text-sm text-sf-secondary mt-1">
        Discover courses created by the community
      </p>

      {/* Search bar */}
      <div className="relative mt-5">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 text-sf-muted"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search courses..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-sf-card border border-sf-border text-sf-text text-sm placeholder:text-sf-muted focus:outline-none focus:border-sf-accent/40 transition-colors"
        />
      </div>

      {/* Filter row */}
      <div className="flex items-center gap-3 mt-4 flex-wrap">
        {/* Level pills */}
        <div className="flex items-center gap-1.5">
          {levels.map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                level === l
                  ? 'bg-sf-accent text-white'
                  : 'bg-sf-elevated text-sf-secondary hover:text-sf-text'
              }`}
            >
              {l === 'all' ? 'All' : l.charAt(0).toUpperCase() + l.slice(1)}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-sf-border" />

        {/* Sort buttons */}
        <div className="flex items-center gap-1.5">
          {sorts.map((s) => (
            <button
              key={s}
              onClick={() => setSort(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                sort === s
                  ? 'bg-sf-accent text-white'
                  : 'bg-sf-elevated text-sf-secondary hover:text-sf-text'
              }`}
            >
              {s === 'popular' ? 'Popular' : 'Newest'}
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {loading && courses.length === 0 && (
        <div className="flex items-center justify-center py-24">
          <svg
            className="animate-spin h-6 w-6 text-sf-accent"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        </div>
      )}

      {/* Empty state */}
      {!loading && courses.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <svg
            className="text-sf-muted mb-4"
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <p className="text-sf-text font-medium">No courses found</p>
          <p className="text-sm text-sf-secondary mt-1">
            Try a different search term or{' '}
            <a
              href="/learn?create=true"
              className="text-sf-accent hover:underline"
            >
              create your own
            </a>
          </p>
        </div>
      )}

      {/* Course grid */}
      {courses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
          {courses.map((course) => {
            const lvl = badge(course.experience_level);
            return (
              <div
                key={course.id}
                className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden hover:border-sf-accent/20 transition-all"
              >
                {/* Accent bar */}
                <div className={`h-1 ${accentBar(course.cover_color)}`} />

                <div className="p-5">
                  <h3 className="text-[15px] font-semibold text-sf-text line-clamp-2">
                    {course.title}
                  </h3>
                  {course.description && (
                    <p className="text-[12px] text-sf-secondary line-clamp-2 mt-1">
                      {course.description}
                    </p>
                  )}

                  {/* Meta row */}
                  <div className="flex items-center gap-3 mt-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${lvl.bg} ${lvl.text}`}
                    >
                      {course.experience_level.charAt(0).toUpperCase() +
                        course.experience_level.slice(1)}
                    </span>
                    <span className="text-[11px] text-sf-muted">
                      {course.enrollment_count} learners
                    </span>
                    <span className="text-[11px] text-sf-muted">
                      {course.total_concepts} lessons
                    </span>
                  </div>

                  {/* Creator */}
                  <p className="text-[11px] text-sf-muted mt-2">
                    {course.creator_name}
                  </p>

                  {/* Action button */}
                  <div className="mt-4">
                    {course.is_enrolled ? (
                      <button
                        onClick={() => router.push(`/learn/${course.id}`)}
                        className="w-full py-2 rounded-xl text-sm font-medium bg-sf-elevated border border-sf-border text-sf-text hover:bg-sf-card transition-colors"
                      >
                        Continue Learning
                      </button>
                    ) : (
                      <button
                        onClick={() => handleEnroll(course.id)}
                        disabled={enrollingId === course.id}
                        className="w-full py-2 rounded-xl text-sm font-medium bg-sf-accent text-white hover:opacity-90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                      >
                        {enrollingId === course.id ? (
                          <>
                            <svg
                              className="animate-spin h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                              />
                            </svg>
                            Enrolling...
                          </>
                        ) : (
                          'Enroll'
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load more */}
      {!loading && courses.length < total && (
        <div className="flex justify-center mt-8">
          <button
            onClick={() => setPage((p) => p + 1)}
            className="px-6 py-2.5 rounded-xl text-sm font-medium bg-sf-elevated border border-sf-border text-sf-text hover:bg-sf-card transition-colors"
          >
            Load More
          </button>
        </div>
      )}

      {/* Loading indicator for load-more */}
      {loading && courses.length > 0 && (
        <div className="flex justify-center mt-6">
          <svg
            className="animate-spin h-5 w-5 text-sf-accent"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
