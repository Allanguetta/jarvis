'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthInit } from '@/hooks/useAuthInit';

interface Lesson {
  id: string;
  title: string;
  explanation: string;
  estimated_minutes: number;
  difficulty: string;
  order_index: number;
}

interface Section {
  id: string;
  title: string;
  order_index: number;
  lessons: Lesson[];
}

interface CourseDetail {
  id: string;
  title: string;
  description: string;
  level: string;
  cover_color: string;
  status: string;
  enrollment_count: number;
  completion_count: number;
  avg_quiz_score: number;
  sections: Section[];
}

export default function AdminCourseDetailPage() {
  useAuthInit();
  const router = useRouter();
  const params = useParams();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Inline editing
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [dirty, setDirty] = useState(false);

  // Sections
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [editingLesson, setEditingLesson] = useState<string | null>(null);
  const [lessonDraft, setLessonDraft] = useState<{ title: string; explanation: string; estimated_minutes: number }>({
    title: '',
    explanation: '',
    estimated_minutes: 0,
  });
  const [savingLesson, setSavingLesson] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchCourse = useCallback(async () => {
    try {
      const data = await api.adminGetCourseDetail(courseId);
      const c = data.course ?? data;
      setCourse(c);
      setDraftTitle(c.title);
      setDraftDesc(c.description || '');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(null), 4000);
      return () => clearTimeout(t);
    }
  }, [success]);

  // Dirty check
  useEffect(() => {
    if (!course) return;
    const titleChanged = draftTitle !== course.title;
    const descChanged = draftDesc !== (course.description || '');
    setDirty(titleChanged || descChanged);
  }, [draftTitle, draftDesc, course]);

  const handleSaveCourse = async () => {
    if (!course || !dirty) return;
    setSaving(true);
    setError(null);
    try {
      const changes: Record<string, string> = {};
      if (draftTitle !== course.title) changes.title = draftTitle;
      if (draftDesc !== (course.description || '')) changes.description = draftDesc;
      await api.adminUpdateCourse(courseId, changes);
      setCourse((prev) => (prev ? { ...prev, ...changes } : prev));
      setDirty(false);
      setEditingTitle(false);
      setEditingDesc(false);
      setSuccess('Course updated');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson.id);
    setLessonDraft({
      title: lesson.title,
      explanation: lesson.explanation || '',
      estimated_minutes: lesson.estimated_minutes || 0,
    });
  };

  const saveLesson = async (lessonId: string) => {
    setSavingLesson(true);
    setError(null);
    try {
      await api.adminUpdateLesson(courseId, lessonId, lessonDraft);
      setEditingLesson(null);
      setSuccess('Lesson updated');
      fetchCourse();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingLesson(false);
    }
  };

  const handleReorder = async (sectionIndex: number, direction: -1 | 1) => {
    if (!course) return;
    const sections = [...course.sections];
    const swapIndex = sectionIndex + direction;
    if (swapIndex < 0 || swapIndex >= sections.length) return;

    [sections[sectionIndex], sections[swapIndex]] = [sections[swapIndex], sections[sectionIndex]];
    setCourse((prev) => (prev ? { ...prev, sections } : prev));

    try {
      await api.adminReorderSections(courseId, sections.map((s) => s.id));
    } catch (err: any) {
      setError(err.message);
      fetchCourse(); // revert on failure
    }
  };

  const handlePublish = async () => {
    if (!course) return;
    try {
      await api.adminPublishCourse(courseId);
      setCourse((prev) => (prev ? { ...prev, status: 'active' } : prev));
      setSuccess('Course published');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!course) return;
    if (!confirm(`Delete "${course.title}"? This cannot be undone.`)) return;
    try {
      await api.adminDeleteCourse(courseId);
      router.push('/admin/courses');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const levelBadge = (level: string) => {
    switch (level) {
      case 'beginner':
        return 'bg-green-500/15 text-green-400';
      case 'intermediate':
        return 'bg-amber-500/15 text-amber-400';
      case 'advanced':
        return 'bg-red-500/15 text-red-400';
      default:
        return 'bg-sf-elevated text-sf-muted';
    }
  };

  const difficultyBadge = (d: string) => {
    switch (d) {
      case 'easy':
        return 'bg-green-500/10 text-green-400';
      case 'medium':
        return 'bg-amber-500/10 text-amber-400';
      case 'hard':
        return 'bg-red-500/10 text-red-400';
      default:
        return 'bg-sf-elevated text-sf-muted';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-6 h-6 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-20">
        <p className="text-sf-muted text-[13px]">Course not found.</p>
        <button
          onClick={() => router.push('/admin/courses')}
          className="mt-3 text-sf-accent text-[13px] hover:underline"
        >
          Back to Courses
        </button>
      </div>
    );
  }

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

      {/* Messages */}
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-[13px] flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 ml-3 flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-300 text-[13px] flex items-center justify-between">
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="text-green-400 hover:text-green-200 ml-3 flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>
      )}

      {/* Course Metadata */}
      <div className="bg-sf-card border border-sf-border rounded-2xl p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Title */}
            {editingTitle ? (
              <input
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={() => setEditingTitle(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditingTitle(false);
                  if (e.key === 'Escape') {
                    setDraftTitle(course.title);
                    setEditingTitle(false);
                  }
                }}
                className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-2 text-lg font-semibold text-sf-text outline-none focus:border-sf-accent/40 mb-2"
              />
            ) : (
              <h1
                onClick={() => setEditingTitle(true)}
                className="text-lg font-semibold text-sf-text cursor-pointer hover:text-sf-accent transition-colors mb-2"
                title="Click to edit"
              >
                {draftTitle || course.title}
              </h1>
            )}

            {/* Description */}
            {editingDesc ? (
              <textarea
                autoFocus
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                onBlur={() => setEditingDesc(false)}
                rows={3}
                className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-2 text-[13px] text-sf-secondary outline-none focus:border-sf-accent/40 resize-none"
              />
            ) : (
              <p
                onClick={() => setEditingDesc(true)}
                className="text-[13px] text-sf-secondary cursor-pointer hover:text-sf-text transition-colors"
                title="Click to edit"
              >
                {draftDesc || course.description || 'Click to add description...'}
              </p>
            )}

            {/* Badges */}
            <div className="flex items-center gap-2 mt-3">
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${levelBadge(course.level)}`}>
                {course.level}
              </span>
              {course.cover_color && (
                <span className="flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-sf-elevated text-sf-muted">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: course.cover_color }} />
                  {course.cover_color}
                </span>
              )}
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  course.status === 'active'
                    ? 'bg-green-500/15 text-green-400'
                    : course.status === 'generating'
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-sf-elevated text-sf-muted'
                }`}
              >
                {course.status}
              </span>
            </div>
          </div>

          {/* Save button */}
          {dirty && (
            <button
              onClick={handleSaveCourse}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[13px] font-medium disabled:opacity-50 transition-colors flex-shrink-0"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                'Save Changes'
              )}
            </button>
          )}
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5">
          <p className="text-[11px] font-semibold text-sf-muted uppercase tracking-wider mb-1">Enrollments</p>
          <p className="text-2xl font-bold text-sf-text">{course.enrollment_count ?? 0}</p>
        </div>
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5">
          <p className="text-[11px] font-semibold text-sf-muted uppercase tracking-wider mb-1">Completions</p>
          <p className="text-2xl font-bold text-sf-text">{course.completion_count ?? 0}</p>
        </div>
        <div className="bg-sf-card border border-sf-border rounded-2xl p-5">
          <p className="text-[11px] font-semibold text-sf-muted uppercase tracking-wider mb-1">Avg Quiz Score</p>
          <p className="text-2xl font-bold text-sf-text">
            {course.avg_quiz_score != null ? `${Math.round(course.avg_quiz_score)}%` : '--'}
          </p>
        </div>
      </div>

      {/* Sections & Lessons Accordion */}
      <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden mb-6">
        <div className="px-5 py-4 bg-sf-elevated border-b border-sf-border">
          <h2 className="text-[13px] font-semibold text-sf-text">
            Sections & Lessons
            <span className="text-sf-muted font-normal ml-2">
              ({course.sections?.length || 0} sections)
            </span>
          </h2>
        </div>

        {!course.sections?.length ? (
          <div className="p-8 text-center text-sf-muted text-[13px]">No sections yet.</div>
        ) : (
          <div className="divide-y divide-sf-border">
            {course.sections.map((section, sIdx) => (
              <div key={section.id}>
                {/* Section header */}
                <div className="flex items-center gap-2 px-5 py-3 hover:bg-sf-elevated/50 transition-colors">
                  {/* Reorder arrows */}
                  <div className="flex flex-col gap-0.5 mr-1">
                    <button
                      onClick={() => handleReorder(sIdx, -1)}
                      disabled={sIdx === 0}
                      className="p-0.5 text-sf-muted hover:text-sf-text disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 15l-6-6-6 6" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleReorder(sIdx, 1)}
                      disabled={sIdx === course.sections.length - 1}
                      className="p-0.5 text-sf-muted hover:text-sf-text disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                  </div>

                  <button
                    onClick={() => toggleSection(section.id)}
                    className="flex-1 flex items-center gap-3 text-left"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={`text-sf-muted transition-transform ${
                        expandedSections.has(section.id) ? 'rotate-90' : ''
                      }`}
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                    <span className="text-[13px] font-medium text-sf-text">{section.title}</span>
                    <span className="text-[11px] text-sf-muted ml-auto">
                      {section.lessons?.length || 0} lessons
                    </span>
                  </button>
                </div>

                {/* Expanded lessons */}
                {expandedSections.has(section.id) && section.lessons && (
                  <div className="bg-sf-bg/50 border-t border-sf-border">
                    {section.lessons.map((lesson) => (
                      <div key={lesson.id} className="border-b border-sf-border/50 last:border-b-0">
                        {/* Lesson row */}
                        <div
                          className="flex items-center gap-3 px-5 pl-14 py-2.5 hover:bg-sf-elevated/30 transition-colors cursor-pointer"
                          onClick={() =>
                            editingLesson === lesson.id
                              ? setEditingLesson(null)
                              : startEditLesson(lesson)
                          }
                        >
                          <span className="text-[13px] text-sf-secondary flex-1">{lesson.title}</span>
                          {lesson.estimated_minutes > 0 && (
                            <span className="text-[11px] text-sf-muted">{lesson.estimated_minutes} min</span>
                          )}
                          {lesson.difficulty && (
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${difficultyBadge(
                                lesson.difficulty
                              )}`}
                            >
                              {lesson.difficulty}
                            </span>
                          )}
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className={`text-sf-muted transition-transform ${
                              editingLesson === lesson.id ? 'rotate-90' : ''
                            }`}
                          >
                            <path d="M9 18l6-6-6-6" />
                          </svg>
                        </div>

                        {/* Inline lesson editor */}
                        {editingLesson === lesson.id && (
                          <div className="px-5 pl-14 pb-4 pt-1 space-y-3 bg-sf-elevated/20">
                            <div>
                              <label className="text-[11px] font-medium text-sf-muted uppercase tracking-wider mb-1 block">
                                Title
                              </label>
                              <input
                                value={lessonDraft.title}
                                onChange={(e) =>
                                  setLessonDraft((prev) => ({ ...prev, title: e.target.value }))
                                }
                                className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-2.5 text-[13px] text-sf-text outline-none focus:border-sf-accent/40 transition-colors"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-medium text-sf-muted uppercase tracking-wider mb-1 block">
                                Explanation
                              </label>
                              <textarea
                                value={lessonDraft.explanation}
                                onChange={(e) =>
                                  setLessonDraft((prev) => ({ ...prev, explanation: e.target.value }))
                                }
                                rows={4}
                                className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-2.5 text-[13px] text-sf-text outline-none focus:border-sf-accent/40 transition-colors resize-none"
                              />
                            </div>
                            <div className="w-32">
                              <label className="text-[11px] font-medium text-sf-muted uppercase tracking-wider mb-1 block">
                                Est. Minutes
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={lessonDraft.estimated_minutes}
                                onChange={(e) =>
                                  setLessonDraft((prev) => ({
                                    ...prev,
                                    estimated_minutes: parseInt(e.target.value) || 0,
                                  }))
                                }
                                className="w-full bg-sf-elevated border border-sf-border rounded-xl px-4 py-2.5 text-[13px] text-sf-text outline-none focus:border-sf-accent/40 transition-colors"
                              />
                            </div>
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => saveLesson(lesson.id)}
                                disabled={savingLesson}
                                className="px-4 py-2 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[12px] font-medium disabled:opacity-50 transition-colors"
                              >
                                {savingLesson ? 'Saving...' : 'Save Lesson'}
                              </button>
                              <button
                                onClick={() => setEditingLesson(null)}
                                className="px-4 py-2 rounded-xl bg-sf-elevated hover:bg-sf-surface text-sf-secondary text-[12px] transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions Row */}
      <div className="flex items-center gap-3">
        {course.status === 'active' ? (
          <button
            onClick={async () => {
              try {
                await api.adminUpdateCourse(courseId, { status: 'archived' });
                setCourse((prev) => (prev ? { ...prev, status: 'archived' } : prev));
                setSuccess('Course unpublished');
              } catch (err: any) {
                setError(err.message);
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-[13px] font-medium transition-colors"
          >
            Unpublish
          </button>
        ) : (
          <button
            onClick={handlePublish}
            className="px-4 py-2.5 rounded-xl bg-green-500/10 text-green-400 hover:bg-green-500/20 text-[13px] font-medium transition-colors"
          >
            Publish
          </button>
        )}
        <button
          onClick={handleDelete}
          className="px-4 py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 text-[13px] font-medium transition-colors"
        >
          Delete Course
        </button>
      </div>
    </div>
  );
}
