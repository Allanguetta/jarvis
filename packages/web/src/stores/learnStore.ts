'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';

export interface Topic {
  id: string;
  title: string;
  description: string;
  order_index: number;
  status: 'locked' | 'available' | 'in_progress' | 'completed';
  total_concepts: number;
  completed_concepts: number;
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  status: 'generating' | 'active' | 'completed' | 'archived';
  source_type: string;
  total_concepts: number;
  completed_concepts: number;
  topics?: Topic[];
  created_at: string;
}

export interface Concept {
  id: string;
  title: string;
  explanation: string;
  key_points: string[];
  difficulty: number;
  topic_title?: string;
  mastery_level?: number;
  diagram?: {
    nodes: Array<{ id: string; label: string; description?: string; type: string }>;
    edges: Array<{ source: string; target: string; label: string }>;
  } | null;
}

export interface Question {
  id: string;
  question_text: string;
  question_type: string;
  options: string[];
  correct_answer: string;
  explanation: string | null;
}

interface LearnState {
  courses: Course[];
  activeCourse: Course | null;
  activeConcept: Concept | null;
  quizQuestions: Question[];
  quizIndex: number;
  quizScore: number;
  studySessionId: string | null;
  loading: boolean;
  generating: boolean;
  chatMessages: Array<{ role: 'user' | 'assistant'; content: string }>;
  chatStreaming: boolean;

  fetchCourses: () => Promise<void>;
  createCourse: (data: { topic?: string; documentIds?: string[] }) => Promise<string>;
  loadCourse: (id: string) => Promise<void>;
  loadLesson: (conceptId: string) => Promise<void>;
  loadQuiz: (topicId: string) => Promise<void>;
  submitAnswer: (questionId: string, answer: string, conceptId: string) => Promise<any>;
  nextQuizQuestion: () => void;
  deleteCourse: (id: string) => Promise<void>;
  sendStudyChat: (message: string) => Promise<void>;
  clearChat: () => void;
  pollCourseStatus: (id: string) => Promise<void>;
}

export const useLearnStore = create<LearnState>((set, get) => ({
  courses: [],
  activeCourse: null,
  activeConcept: null,
  quizQuestions: [],
  quizIndex: 0,
  quizScore: 0,
  studySessionId: null,
  loading: false,
  generating: false,
  chatMessages: [],
  chatStreaming: false,

  fetchCourses: async () => {
    set({ loading: true });
    try {
      const courses = await api.listCourses();
      set({ courses: Array.isArray(courses) ? courses : [] });
    } catch {
      set({ courses: [] });
    } finally {
      set({ loading: false });
    }
  },

  createCourse: async (data) => {
    set({ generating: true });
    try {
      const result = await api.createCourse(data);
      return result.id;
    } finally {
      set({ generating: false });
    }
  },

  loadCourse: async (id) => {
    set({ loading: true });
    try {
      const course = await api.getCourse(id);
      set({ activeCourse: course });
    } catch {
      // non-fatal
    } finally {
      set({ loading: false });
    }
  },

  loadLesson: async (conceptId) => {
    set({ loading: true });
    try {
      const data = await api.getLesson(conceptId);
      set({ activeConcept: data.concept || data });
    } catch {
      // non-fatal
    } finally {
      set({ loading: false });
    }
  },

  loadQuiz: async (topicId) => {
    set({ loading: true });
    try {
      const course = get().activeCourse;
      if (course) {
        const session = await api.startStudySession(course.id, 'quiz');
        set({ studySessionId: session.sessionId });
      }
      const data = await api.getQuiz(topicId);
      set({ quizQuestions: data.questions || data || [], quizIndex: 0, quizScore: 0 });
    } catch {
      set({ quizQuestions: [] });
    } finally {
      set({ loading: false });
    }
  },

  submitAnswer: async (questionId, answer, conceptId) => {
    const sessionId = get().studySessionId;
    if (!sessionId) return null;
    try {
      const result = await api.submitAnswer({ questionId, answer, sessionId, conceptId });
      if (result.correct) {
        set((s) => ({ quizScore: s.quizScore + 1 }));
      }
      return result;
    } catch {
      return null;
    }
  },

  nextQuizQuestion: () => {
    set((s) => ({ quizIndex: s.quizIndex + 1 }));
  },

  deleteCourse: async (id) => {
    try {
      await api.deleteCourse(id);
      set((s) => ({ courses: s.courses.filter((c) => c.id !== id) }));
    } catch {
      // non-fatal
    }
  },

  sendStudyChat: async (message) => {
    const course = get().activeCourse;
    if (!course) return;

    const history = get().chatMessages.map((m) => ({ role: m.role, content: m.content }));
    set((s) => ({
      chatMessages: [...s.chatMessages, { role: 'user' as const, content: message }],
      chatStreaming: true,
    }));

    try {
      const response = await api.studyChatStream(course.id, message, history);
      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        for (const line of text.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === 'delta') {
              fullContent += event.data;
            }
          } catch { /* skip */ }
        }
      }

      set((s) => ({
        chatMessages: [...s.chatMessages, { role: 'assistant' as const, content: fullContent }],
      }));
    } catch {
      set((s) => ({
        chatMessages: [...s.chatMessages, { role: 'assistant' as const, content: 'Sorry, I had trouble responding. Please try again.' }],
      }));
    } finally {
      set({ chatStreaming: false });
    }
  },

  clearChat: () => set({ chatMessages: [] }),

  pollCourseStatus: async (id) => {
    const poll = async () => {
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        try {
          const course = await api.getCourse(id);
          if (course.status !== 'generating') {
            set({ activeCourse: course });
            get().fetchCourses();
            return;
          }
        } catch { break; }
      }
    };
    return poll();
  },
}));
