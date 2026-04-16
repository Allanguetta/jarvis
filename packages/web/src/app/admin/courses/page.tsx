'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthInit } from '@/hooks/useAuthInit';

interface CourseRow {
  id: string;
  title: string;
  source_type: 'admin' | 'document' | 'topic';
  status: 'active' | 'generating' | 'archived';
  section_count: number;
  lesson_count: number;
  enrollment_count: number;
  created_at: string;
}

interface ParsedCourse {
  title: string;
  description?: string;
  sections: Array<{ title: string; lessons: any[] }>;
  [key: string]: any;
}

export default function AdminCoursesPage() {
  useAuthInit();
  const router = useRouter();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedCourse | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchCourses = useCallback(async () => {
    try {
      const data = await api.adminListCourses();
      setCourses(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Auto-dismiss messages
  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(null), 5000);
      return () => clearTimeout(t);
    }
  }, [success]);

  const handleFile = (file: File) => {
    setError(null);
    setSuccess(null);
    if (!file.name.endsWith('.json')) {
      setError('Only .json files are supported');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (!data.title || !data.sections) {
          setError('Invalid format: JSON must have "title" and "sections" fields');
          return;
        }
        setPreview(data);
      } catch {
        setError('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleImport = async () => {
    if (!preview) return;
    setImporting(true);
    setError(null);
    try {
      const result = await api.adminImportCourse(preview);
      setSuccess(`Imported "${result.title}" -- ${result.sectionCount} sections, ${result.lessonCount} lessons`);
      setPreview(null);
      setShowImport(false);
      fetchCourses();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await api.adminDeleteCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
      setSuccess(`Deleted "${title}"`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await api.adminPublishCourse(id);
      fetchCourses();
      setSuccess('Course published');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const totalLessons =
    preview?.sections?.reduce((sum, s) => sum + (s.lessons?.length || 0), 0) || 0;

  const sourceBadge = (type: string) => {
    switch (type) {
      case 'admin':
        return 'bg-blue-500/15 text-blue-400';
      case 'document':
        return 'bg-amber-500/15 text-amber-400';
      case 'topic':
        return 'bg-purple-500/15 text-purple-400';
      default:
        return 'bg-sf-elevated text-sf-muted';
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/15 text-green-400';
      case 'generating':
        return 'bg-amber-500/15 text-amber-400';
      case 'archived':
        return 'bg-sf-elevated text-sf-muted';
      default:
        return 'bg-sf-elevated text-sf-muted';
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-sf-text">Courses</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setShowImport((v) => !v);
              setPreview(null);
            }}
            className="px-4 py-2 rounded-xl bg-sf-elevated border border-sf-border text-[13px] font-medium text-sf-secondary hover:text-sf-text hover:bg-sf-surface transition-colors"
          >
            Import JSON
          </button>
          <button
            onClick={() => router.push('/admin/courses/create')}
            className="px-4 py-2 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[13px] font-medium transition-colors"
          >
            Create with AI
          </button>
        </div>
      </div>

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

      {/* Import Drop Zone */}
      {showImport && !preview && (
        <div
          className={`mb-6 border-2 border-dashed rounded-2xl p-10 text-center transition-colors cursor-pointer ${
            dragOver
              ? 'border-sf-accent bg-sf-accent/5'
              : 'border-sf-border hover:border-sf-accent/30 bg-sf-card'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <svg className="w-10 h-10 mx-auto mb-3 text-sf-muted/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <p className="text-sf-secondary text-[13px] mb-1">
            Drop a <span className="text-sf-accent font-medium">.json</span> course file here
          </p>
          <p className="text-sf-muted text-[11px]">or click to browse</p>
        </div>
      )}

      {/* Import Preview */}
      {preview && (
        <div className="mb-6 bg-sf-card border border-sf-border rounded-2xl p-6">
          <h2 className="text-[15px] font-semibold text-sf-text mb-1">{preview.title}</h2>
          {preview.description && (
            <p className="text-sf-muted text-[13px] mb-4">{preview.description}</p>
          )}
          <div className="flex gap-4 text-[12px] text-sf-secondary mb-4">
            <span>{preview.sections.length} sections</span>
            <span>{totalLessons} lessons</span>
          </div>
          <div className="space-y-1 mb-5 max-h-48 overflow-y-auto">
            {preview.sections.map((s, i) => (
              <div key={i} className="flex items-center gap-3 text-[13px] py-2 px-3 rounded-lg bg-sf-elevated">
                <span className="text-sf-muted font-mono text-[11px] w-5 text-right">{i + 1}</span>
                <span className="text-sf-text">{s.title}</span>
                <span className="text-sf-muted text-[11px] ml-auto">{s.lessons?.length || 0} lessons</span>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleImport}
              disabled={importing}
              className="px-5 py-2.5 rounded-xl bg-sf-accent hover:bg-sf-accent/90 text-white text-[13px] font-medium disabled:opacity-50 transition-colors"
            >
              {importing ? (
                <span className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Importing...
                </span>
              ) : (
                'Import'
              )}
            </button>
            <button
              onClick={() => {
                setPreview(null);
                setShowImport(false);
              }}
              className="px-4 py-2.5 rounded-xl bg-sf-elevated hover:bg-sf-surface text-sf-secondary text-[13px] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Courses Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-20">
          <svg className="w-12 h-12 mx-auto mb-3 text-sf-muted/20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
            <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
          </svg>
          <p className="text-sf-muted text-[13px] mb-1">No courses yet</p>
          <p className="text-sf-muted/60 text-[12px]">Create a course with AI or import a JSON file to get started.</p>
        </div>
      ) : (
        <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-sf-elevated">
                <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Title</th>
                <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Source</th>
                <th className="text-left text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Sections</th>
                <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Lessons</th>
                <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Enrollments</th>
                <th className="text-right text-[11px] font-semibold text-sf-muted uppercase tracking-wider px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id} className="group hover:bg-sf-elevated/50 transition-colors">
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border">
                    <button
                      onClick={() => router.push(`/admin/courses/${c.id}`)}
                      className="text-sf-text font-medium hover:text-sf-accent transition-colors text-left"
                    >
                      {c.title}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${sourceBadge(c.source_type)}`}>
                      {c.source_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${statusBadge(c.status)}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border text-right text-sf-secondary">
                    {c.section_count}
                  </td>
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border text-right text-sf-secondary">
                    {c.lesson_count}
                  </td>
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border text-right text-sf-secondary">
                    {c.enrollment_count}
                  </td>
                  <td className="px-4 py-3 text-[13px] border-t border-sf-border text-right">
                    <div className="flex gap-2 justify-end">
                      {c.status !== 'active' && c.status !== 'generating' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePublish(c.id);
                          }}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 font-medium transition-colors"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(c.id, c.title);
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 font-medium transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
