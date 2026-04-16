'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthInit } from '@/hooks/useAuthInit';
import { useLearnStore, type Course } from '@/stores/learnStore';
import { api } from '@/lib/api';

// ==================== Course Card ====================

const statusConfig: Record<string, { label: string; dot: string; text: string; bg: string }> = {
  generating: { label: 'GENERATING', dot: 'bg-sf-accent animate-pulse', text: 'text-sf-accent', bg: 'bg-sf-accent/8 border-sf-accent/15' },
  active: { label: 'ACTIVE', dot: 'bg-sf-teal', text: 'text-sf-teal', bg: 'bg-sf-teal/8 border-sf-teal/15' },
  completed: { label: 'COMPLETED', dot: 'bg-sf-success', text: 'text-sf-success', bg: 'bg-sf-success/8 border-sf-success/15' },
  archived: { label: 'FAILED', dot: 'bg-sf-coral', text: 'text-sf-coral', bg: 'bg-sf-coral/8 border-sf-coral/15' },
};

const barColors = ['bar-left-accent', 'bar-left-teal', 'bar-left-coral'];

function CourseCard({ course, index, onClick, onDelete }: { course: Course; index: number; onClick: () => void; onDelete: () => void }) {
  const progress = course.total_concepts > 0 ? Math.round((course.completed_concepts / course.total_concepts) * 100) : 0;
  const status = statusConfig[course.status] || statusConfig.archived;

  return (
    <div
      onClick={onClick}
      className={`group relative bg-sf-card ${barColors[index % 3]} rounded-xl p-4 cursor-pointer transition-all duration-200 hover:bg-sf-elevated hover:shadow-lg hover:shadow-black/20`}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className={`absolute top-3 right-3 p-1.5 rounded-lg hover:text-sf-coral hover:bg-sf-coral/10 transition-all ${
          course.status === 'archived' ? 'opacity-100 text-sf-coral/60' : 'opacity-0 group-hover:opacity-100 text-sf-muted/30'
        }`}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>

      <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border sf-label ${status.bg} ${status.text} mb-3`}>
        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
        {status.label}
      </div>

      <h3 className="text-[14px] font-semibold text-sf-text mb-1 line-clamp-2 leading-snug">{course.title}</h3>
      {course.description && <p className="text-[12px] text-sf-secondary line-clamp-2 leading-relaxed mb-3">{course.description}</p>}

      {course.status === 'active' && course.total_concepts > 0 && (
        <div>
          <div className="flex justify-between sf-label mb-1.5">
            <span>{course.completed_concepts}/{course.total_concepts} lessons</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1 bg-sf-bg rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-sf-accent to-amber-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {course.status === 'generating' && (
        <div className="mt-2">
          <div className="h-1 bg-sf-bg rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-sf-accent to-amber-400 rounded-full w-2/3 shimmer" />
          </div>
          <p className="sf-label text-sf-accent/50 mt-1.5">Building your course...</p>
        </div>
      )}
    </div>
  );
}

// ==================== Course Creation Wizard ====================

type Step = 'topic' | 'level' | 'goal' | 'time' | 'source' | 'confirm';

const levels = [
  { id: 'beginner', label: 'Beginner', desc: 'New to this topic, start from the basics', icon: '🌱' },
  { id: 'intermediate', label: 'Intermediate', desc: 'Know the fundamentals, want to go deeper', icon: '📈' },
  { id: 'advanced', label: 'Advanced', desc: 'Experienced, looking for expert-level content', icon: '🚀' },
];

const goals = [
  { id: 'understand', label: 'Understand the concepts', desc: 'Build a solid mental model', icon: '🧠' },
  { id: 'exam', label: 'Prepare for an exam', desc: 'Focused study with quizzes', icon: '📝' },
  { id: 'build', label: 'Build something', desc: 'Practical, project-oriented learning', icon: '🔨' },
  { id: 'explore', label: 'Just exploring', desc: 'Curiosity-driven, no pressure', icon: '🔍' },
];

const timeCommitments = [
  { id: '5', label: '5 min/day', desc: 'Quick daily habit', icon: '⏱️' },
  { id: '15', label: '15 min/day', desc: 'Focused micro-sessions', icon: '☕' },
  { id: '30', label: '30 min/day', desc: 'Steady progress', icon: '📖' },
  { id: '60', label: '60+ min/day', desc: 'Deep study sessions', icon: '🎯' },
];

function CreationWizard({ onComplete, onCancel }: { onComplete: (data: any) => void; onCancel: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('topic');
  const [topic, setTopic] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState<Array<{ id: string; name: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [searchingRecs, setSearchingRecs] = useState(false);
  const recDebounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (recDebounceRef.current) clearTimeout(recDebounceRef.current);
    if (topic.trim().length < 3) { setRecommendations([]); return; }
    recDebounceRef.current = setTimeout(async () => {
      setSearchingRecs(true);
      try {
        const results = await api.searchPublicCourses(topic.trim());
        setRecommendations(results);
      } catch { setRecommendations([]); }
      setSearchingRecs(false);
    }, 400);
    return () => { if (recDebounceRef.current) clearTimeout(recDebounceRef.current); };
  }, [topic]);

  const handleEnrollRecommendation = async (courseId: string) => {
    try {
      await api.enrollInCourse(courseId);
      onCancel();
      router.push(`/learn/${courseId}`);
    } catch { /* handle error */ }
  };

  const uploadedDocIds = uploadedDocs.map((d) => d.id);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const r = await api.uploadDocument(file);
        setUploadedDocs((prev) => [...prev, { id: r.document.id, name: file.name }]);
      }
    } catch {}
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const removeDoc = (id: string) => {
    setUploadedDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const toggleGoal = (id: string) => {
    setSelectedGoals((prev) => prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]);
  };

  const canProceed = () => {
    switch (step) {
      case 'topic': return topic.trim().length > 0;
      case 'level': return selectedLevel !== '';
      case 'goal': return selectedGoals.length > 0;
      case 'time': return selectedTime !== '';
      case 'source': return true;
      case 'confirm': return true;
    }
  };

  const nextStep = () => {
    const order: Step[] = ['topic', 'level', 'goal', 'time', 'source', 'confirm'];
    const idx = order.indexOf(step);
    if (idx < order.length - 1) setStep(order[idx + 1]);
  };

  const prevStep = () => {
    const order: Step[] = ['topic', 'level', 'goal', 'time', 'source', 'confirm'];
    const idx = order.indexOf(step);
    if (idx > 0) setStep(order[idx - 1]);
  };

  const handleFinish = () => {
    onComplete({
      topic: topic.trim(),
      level: selectedLevel,
      goals: selectedGoals,
      timeCommitment: selectedTime,
      documentIds: uploadedDocIds.length > 0 ? uploadedDocIds : undefined,
    });
  };

  const stepIndex = ['topic', 'level', 'goal', 'time', 'source', 'confirm'].indexOf(step);
  const totalSteps = 6;

  return (
    <div className="w-full max-w-2xl mx-auto animate-fade-in-up">
      <div className="bg-sf-card border border-sf-border-sub rounded-2xl overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-sf-bg">
          <div className="h-full bg-gradient-to-r from-sf-accent to-amber-500 transition-all duration-500" style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }} />
        </div>

        <div className="p-8">
          {/* Step indicator */}
          <div className="flex items-center justify-between mb-6">
            <p className="sf-label text-sf-accent">STEP {stepIndex + 1} OF {totalSteps}</p>
            <button onClick={onCancel} className="text-sf-muted/30 hover:text-sf-muted text-xs transition-colors">Cancel</button>
          </div>

          {/* Step: Topic */}
          {step === 'topic' && (
            <div>
              <h2 className="text-xl font-bold text-sf-text mb-2">What do you want to learn?</h2>
              <p className="text-sm text-sf-secondary mb-5">Enter a topic, subject, or skill you'd like to master.</p>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && canProceed() && nextStep()}
                placeholder="e.g. Machine Learning, React, Organic Chemistry..."
                className="w-full bg-sf-bg border border-sf-border-sub rounded-xl px-4 py-3 text-[14px] text-sf-text placeholder:text-sf-muted/30 outline-none focus:border-sf-accent/30 transition-colors"
                autoFocus
              />
              {(recommendations.length > 0 || searchingRecs) && topic.trim().length >= 3 && (
                <div className="mt-3 border border-sf-border rounded-xl overflow-hidden bg-sf-card">
                  <div className="px-3 py-2 border-b border-sf-border bg-sf-elevated">
                    <p className="text-[10px] font-bold tracking-widest text-sf-muted uppercase">Existing Courses</p>
                  </div>
                  {searchingRecs && recommendations.length === 0 ? (
                    <div className="px-4 py-3 text-[12px] text-sf-muted">Searching...</div>
                  ) : (
                    recommendations.map((course) => (
                      <div key={course.id} className="flex items-center gap-3 px-4 py-3 border-b border-sf-border last:border-0 hover:bg-sf-elevated/50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-sf-text truncate">{course.title}</p>
                          {course.description && <p className="text-[11px] text-sf-secondary truncate mt-0.5">{course.description}</p>}
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-medium text-sf-accent">{course.experience_level}</span>
                            <span className="text-[10px] text-sf-muted">{course.enrollment_count || 0} learners</span>
                            <span className="text-[10px] text-sf-muted">{course.total_concepts || 0} lessons</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleEnrollRecommendation(course.id)}
                          className="px-3 py-1.5 bg-sf-accent/10 text-sf-accent text-[12px] font-medium rounded-lg hover:bg-sf-accent/20 transition-colors flex-shrink-0"
                        >
                          Enroll
                        </button>
                      </div>
                    ))
                  )}
                  {recommendations.length > 0 && (
                    <div className="px-4 py-2 bg-sf-bg border-t border-sf-border">
                      <p className="text-[10px] text-sf-muted text-center">Or continue below to create your own course</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step: Experience Level */}
          {step === 'level' && (
            <div>
              <h2 className="text-xl font-bold text-sf-text mb-2">What's your experience level?</h2>
              <p className="text-sm text-sf-secondary mb-5">This helps us tailor the difficulty and pacing.</p>
              <div className="space-y-2">
                {levels.map((level) => (
                  <button
                    key={level.id}
                    onClick={() => setSelectedLevel(level.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                      selectedLevel === level.id
                        ? 'border-sf-accent/40 bg-sf-accent/8'
                        : 'border-sf-border-sub bg-sf-bg hover:border-sf-border hover:bg-sf-elevated'
                    }`}
                  >
                    <span className="text-2xl">{level.icon}</span>
                    <div>
                      <p className={`text-[14px] font-semibold ${selectedLevel === level.id ? 'text-sf-accent' : 'text-sf-text'}`}>{level.label}</p>
                      <p className="text-[12px] text-sf-secondary">{level.desc}</p>
                    </div>
                    {selectedLevel === level.id && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sf-accent ml-auto flex-shrink-0">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step: Learning Goals */}
          {step === 'goal' && (
            <div>
              <h2 className="text-xl font-bold text-sf-text mb-2">What's your goal?</h2>
              <p className="text-sm text-sf-secondary mb-5">Select all that apply.</p>
              <div className="space-y-2">
                {goals.map((goal) => {
                  const selected = selectedGoals.includes(goal.id);
                  return (
                    <button
                      key={goal.id}
                      onClick={() => toggleGoal(goal.id)}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-sf-teal/40 bg-sf-teal/8'
                          : 'border-sf-border-sub bg-sf-bg hover:border-sf-border hover:bg-sf-elevated'
                      }`}
                    >
                      <span className="text-2xl">{goal.icon}</span>
                      <div>
                        <p className={`text-[14px] font-semibold ${selected ? 'text-sf-teal' : 'text-sf-text'}`}>{goal.label}</p>
                        <p className="text-[12px] text-sf-secondary">{goal.desc}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ml-auto flex-shrink-0 transition-all ${
                        selected ? 'border-sf-teal bg-sf-teal' : 'border-sf-muted/20'
                      }`}>
                        {selected && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step: Time Commitment */}
          {step === 'time' && (
            <div>
              <h2 className="text-xl font-bold text-sf-text mb-2">How much time can you commit?</h2>
              <p className="text-sm text-sf-secondary mb-5">We'll pace your lessons accordingly.</p>
              <div className="space-y-2">
                {timeCommitments.map((tc) => (
                  <button
                    key={tc.id}
                    onClick={() => setSelectedTime(tc.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                      selectedTime === tc.id
                        ? 'border-sf-accent/40 bg-sf-accent/8'
                        : 'border-sf-border-sub bg-sf-bg hover:border-sf-border hover:bg-sf-elevated'
                    }`}
                  >
                    <span className="text-2xl">{tc.icon}</span>
                    <div>
                      <p className={`text-[14px] font-semibold ${selectedTime === tc.id ? 'text-sf-accent' : 'text-sf-text'}`}>{tc.label}</p>
                      <p className="text-[12px] text-sf-secondary">{tc.desc}</p>
                    </div>
                    {selectedTime === tc.id && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sf-accent ml-auto flex-shrink-0">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step: Source Material */}
          {step === 'source' && (
            <div>
              <h2 className="text-xl font-bold text-sf-text mb-2">Got study material?</h2>
              <p className="text-sm text-sf-secondary mb-5">
                Upload textbooks, PDFs, or notes. You can upload <strong className="text-sf-text">multiple files</strong> — we'll cross-reference them to create a unified course.
              </p>
              <input ref={fileRef} type="file" accept=".pdf,.txt,.md,.docx" multiple onChange={handleUpload} className="hidden" />

              {/* Uploaded files list */}
              {uploadedDocs.length > 0 && (
                <div className="space-y-2 mb-4">
                  {uploadedDocs.map((doc) => (
                    <div key={doc.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-sf-bg border border-sf-border-sub">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-accent flex-shrink-0">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" />
                      </svg>
                      <span className="text-[13px] text-sf-text truncate flex-1">{doc.name}</span>
                      <button onClick={() => removeDoc(doc.id)} className="p-1 rounded text-sf-muted/30 hover:text-sf-coral transition-colors">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="w-full flex items-center justify-center gap-3 p-5 rounded-xl border-2 border-dashed border-sf-border hover:border-sf-accent/30 bg-sf-bg hover:bg-sf-accent/[0.03] transition-all"
              >
                {uploading ? (
                  <div className="w-5 h-5 border-2 border-sf-accent/30 border-t-sf-accent rounded-full animate-spin" />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-muted">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                  </svg>
                )}
                <div className="text-left">
                  <p className="text-[13px] text-sf-text font-medium">{uploading ? 'Uploading...' : uploadedDocs.length > 0 ? 'Add more files' : 'Upload files'}</p>
                  <p className="text-[11px] text-sf-muted">PDF, TXT, MD, DOCX — multiple files supported</p>
                </div>
              </button>

              <p className="text-[11px] text-sf-muted/40 mt-4 text-center">
                {uploadedDocs.length > 0
                  ? `${uploadedDocs.length} source${uploadedDocs.length !== 1 ? 's' : ''} — we'll extract chapters and cross-reference them`
                  : 'Skip this step to create a topic-based course with web research'}
              </p>
            </div>
          )}

          {/* Step: Confirm */}
          {step === 'confirm' && (
            <div>
              <h2 className="text-xl font-bold text-sf-text mb-2">Ready to generate?</h2>
              <p className="text-sm text-sf-secondary mb-5">Here's what we'll build:</p>
              <div className="bg-sf-bg rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="sf-label text-sf-muted">TOPIC</span>
                  <span className="text-[14px] text-sf-text font-medium">{topic}</span>
                </div>
                <div className="h-px bg-sf-border-sub" />
                <div className="flex items-center justify-between">
                  <span className="sf-label text-sf-muted">LEVEL</span>
                  <span className="text-[14px] text-sf-text">{levels.find((l) => l.id === selectedLevel)?.label}</span>
                </div>
                <div className="h-px bg-sf-border-sub" />
                <div className="flex items-center justify-between">
                  <span className="sf-label text-sf-muted">GOALS</span>
                  <span className="text-[13px] text-sf-text">{selectedGoals.map((g) => goals.find((x) => x.id === g)?.label).join(', ')}</span>
                </div>
                <div className="h-px bg-sf-border-sub" />
                <div className="flex items-center justify-between">
                  <span className="sf-label text-sf-muted">TIME</span>
                  <span className="text-[13px] text-sf-text">{timeCommitments.find((t) => t.id === selectedTime)?.label || 'Not set'}</span>
                </div>
                <div className="h-px bg-sf-border-sub" />
                <div className="flex items-center justify-between">
                  <span className="sf-label text-sf-muted">MODE</span>
                  <span className="text-[13px] text-sf-text">
                    {uploadedDocs.length > 0 && topic.trim()
                      ? 'Hybrid (docs + web)'
                      : uploadedDocs.length > 0
                      ? `From ${uploadedDocs.length} document${uploadedDocs.length !== 1 ? 's' : ''}`
                      : 'Topic + web research'}
                  </span>
                </div>
                {uploadedDocs.length > 0 && (
                  <>
                    <div className="h-px bg-sf-border-sub" />
                    <div>
                      <span className="sf-label text-sf-muted block mb-1.5">SOURCES</span>
                      {uploadedDocs.map((doc) => (
                        <p key={doc.id} className="text-[12px] text-sf-secondary truncate">{doc.name}</p>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-6">
            {stepIndex > 0 ? (
              <button onClick={prevStep} className="flex items-center gap-1.5 text-[13px] text-sf-muted hover:text-sf-text transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                Back
              </button>
            ) : <div />}

            {step === 'confirm' ? (
              <button
                onClick={handleFinish}
                className="px-6 py-2.5 bg-gradient-to-r from-sf-accent to-amber-600 text-sf-bg text-[13px] font-semibold rounded-xl hover:from-sf-accent/90 hover:to-amber-500 transition-all shadow-lg shadow-sf-accent/15"
              >
                Generate Course
              </button>
            ) : step === 'source' ? (
              <button
                onClick={nextStep}
                className="px-5 py-2.5 bg-sf-accent/10 text-sf-accent text-[13px] font-medium rounded-xl hover:bg-sf-accent/15 transition-all"
              >
                {uploadedDocIds.length > 0 ? 'Continue' : 'Skip'}
              </button>
            ) : (
              <button
                onClick={nextStep}
                disabled={!canProceed()}
                className="px-5 py-2.5 bg-sf-accent/10 text-sf-accent text-[13px] font-medium rounded-xl hover:bg-sf-accent/15 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                Continue
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== Learn Page ====================

export default function LearnPage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const router = useRouter();
  const searchParams = useSearchParams();
  const courses = useLearnStore((s) => s.courses);
  const fetchCourses = useLearnStore((s) => s.fetchCourses);
  const createCourse = useLearnStore((s) => s.createCourse);
  const deleteCourse = useLearnStore((s) => s.deleteCourse);
  const pollCourseStatus = useLearnStore((s) => s.pollCourseStatus);
  const generating = useLearnStore((s) => s.generating);
  const loading = useLearnStore((s) => s.loading);

  const [showWizard, setShowWizard] = useState(searchParams.get('create') === 'true');

  useEffect(() => {
    if (isLoaded && isSignedIn) fetchCourses();
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    if (searchParams.get('create') === 'true') setShowWizard(true);
  }, [searchParams]);

  const handleWizardComplete = async (data: { topic: string; level: string; goals: string[]; timeCommitment: string; documentIds?: string[] }) => {
    const courseData: any = {
      topic: `${data.topic} (Level: ${data.level}, Goals: ${data.goals.join(', ')}, Time: ${data.timeCommitment} min/day)`,
    };
    if (data.documentIds) courseData.documentIds = data.documentIds;

    const id = await createCourse(courseData);
    setShowWizard(false);
    fetchCourses();
    pollCourseStatus(id);
    router.push(`/learn/${id}`);
  };

  if (showWizard) {
    return (
      <div className="min-h-full flex items-center justify-center p-6 py-12">
        <CreationWizard onComplete={handleWizardComplete} onCancel={() => setShowWizard(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-full px-4 py-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-sf-text tracking-tight mb-1">Your Courses</h1>
        <p className="text-sm text-sf-secondary">Personalized learning paths built by AI</p>
      </div>

      {loading && courses.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-sf-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-sf-card flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sf-accent">
              <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
            </svg>
          </div>
          <h3 className="text-sf-text font-semibold mb-1">No courses yet</h3>
          <p className="text-sm text-sf-secondary mb-5">Create your first course to start learning</p>
          <button
            onClick={() => setShowWizard(true)}
            className="px-5 py-2.5 bg-gradient-to-r from-sf-accent to-amber-600 text-sf-bg text-[13px] font-semibold rounded-xl hover:from-sf-accent/90 hover:to-amber-500 transition-all shadow-lg shadow-sf-accent/15"
          >
            Create Your First Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course, i) => (
            <CourseCard
              key={course.id}
              course={course}
              index={i}
              onClick={() => router.push(`/learn/${course.id}`)}
              onDelete={() => deleteCourse(course.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
