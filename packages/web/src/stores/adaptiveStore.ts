'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';

// ── Types mirrored from backend ────────────────────────────────────────────

export interface KnowledgeMapNode {
  id:           string;
  title:        string;
  topicTitle:   string;
  topicId:      string;
  mastery:      number;
  masteryRaw:   number;
  status:       'not_started' | 'learning' | 'developing' | 'mastered' | 'forgotten';
  difficulty:   number;
  orderIndex:   number;
  timesStudied: number;
  isLeech:      boolean;
  prerequisites: string[];
}

export interface KnowledgeMap {
  nodes: KnowledgeMapNode[];
  edges: Array<{ source: string; target: string; type: string }>;
  summary: {
    totalConcepts:  number;
    mastered:       number;
    learning:       number;
    notStarted:     number;
    struggling:     number;
    avgMastery:     number;
    completionPct:  number;
  };
}

export interface NextConcept {
  conceptId:      string;
  conceptTitle:   string;
  reason:         string;
  predictedScore: number;
  masteryLevel:   number;
  dueForReview:   boolean;
}

export interface ReviewItem {
  conceptId:    string;
  conceptTitle: string;
  topicTitle:   string;
  difficulty:   number;
  masteryLevel: number;
  isLeech:      boolean;
  nextReviewDate: string;
  intervalDays: number;
}

export interface DailyReviewQueue {
  dueReviews:       ReviewItem[];
  newConcepts:      ReviewItem[];
  totalDue:         number;
  estimatedMinutes: number;
}

export interface AdaptiveQuizSession {
  sessionId:        string;
  userId:           string;
  courseId:         string;
  status:           'active' | 'completed' | 'abandoned';
  thetaEstimate:    number;
  thetaSE:          number;
  itemsAdministered: unknown[];
}

export interface NextQuizItem {
  questionId:    string;
  conceptId:     string;
  itemNumber:    number;
  thetaEstimate: number;
  thetaSE:       number;
  expectedP:     number;
}

export interface QuizCompleteResult {
  sessionId:          string;
  ability:            number;
  se:                 number;
  ciLower:            number;
  ciUpper:            number;
  itemsCount:         number;
  percentileEstimate: number;
  terminationReason:  string;
  performance:        Array<{ conceptId: string; correct: boolean; difficulty: number }>;
}

export interface VelocityPoint {
  date:             string;
  correctRate:      number;
  questionsAnswered: number;
  masteryAvg:       number;
}

export interface StudentAnalytics {
  knowledgeMap:     KnowledgeMap;
  velocity:         VelocityPoint[];
  timeEstimates:    Array<{
    topicId:        string;
    topicTitle:     string;
    daysToMastery:  number;
    masteryNow:     number;
    conceptsLeft:   number;
  }>;
  strengths:        Array<{ conceptId: string; title: string; mastery: number }>;
  weaknesses:       Array<{ conceptId: string; title: string; mastery: number }>;
  ability:          { theta: number; se: number; label: string };
  streakDays:       number;
  totalStudyMinutes: number;
}

export interface ContentRecommendation {
  category:    string;
  title:       string;
  description: string;
  conceptId?:  string;
  conceptTitle?: string;
  actionLabel: string;
  actionType:  string;
  urgency:     'high' | 'medium' | 'low';
}

// ── Store ──────────────────────────────────────────────────────────────────

interface AdaptiveState {
  // Knowledge state
  knowledgeMap:       KnowledgeMap | null;
  nextConcept:        NextConcept | null;
  reviewQueue:        DailyReviewQueue | null;
  recommendations:    ContentRecommendation[];

  // CAT quiz
  quizSession:        AdaptiveQuizSession | null;
  currentQuizItem:    NextQuizItem | null;
  quizResult:         QuizCompleteResult | null;

  // Analytics
  analytics:          StudentAnalytics | null;

  // Loading states
  loadingMap:         boolean;
  loadingAnalytics:   boolean;
  loadingQuiz:        boolean;

  // Actions
  loadKnowledgeMap:   (courseId: string) => Promise<void>;
  loadNextConcept:    (courseId: string) => Promise<void>;
  loadReviewQueue:    (courseId: string) => Promise<void>;
  loadAnalytics:      (courseId: string) => Promise<void>;
  loadRecommendations:(courseId: string, conceptId: string) => Promise<void>;

  recordResponse:     (params: {
    conceptId: string;
    courseId: string;
    correct: boolean;
    questionId?: string;
  }) => Promise<{ mastery: number; masteryDelta: number }>;

  startAdaptiveQuiz:  (courseId: string) => Promise<void>;
  submitQuizAnswer:   (questionId: string, correct: boolean) => Promise<void>;
  abandonQuiz:        () => void;

  resetLeech:         (conceptId: string) => Promise<void>;
  seedIRTParams:      (courseId: string) => Promise<void>;
  inferPrerequisites: (courseId: string) => Promise<void>;

  submitSRReview:     (params: {
    conceptId: string;
    courseId: string;
    correct: boolean;
    confidence?: 'low' | 'medium' | 'high';
  }) => Promise<void>;
}

export const useAdaptiveStore = create<AdaptiveState>((set, get) => ({
  knowledgeMap:    null,
  nextConcept:     null,
  reviewQueue:     null,
  recommendations: [],
  quizSession:     null,
  currentQuizItem: null,
  quizResult:      null,
  analytics:       null,
  loadingMap:      false,
  loadingAnalytics: false,
  loadingQuiz:     false,

  loadKnowledgeMap: async (courseId) => {
    set({ loadingMap: true });
    try {
      const map = await api.adaptive.getKnowledgeMap(courseId);
      set({ knowledgeMap: map });
    } finally {
      set({ loadingMap: false });
    }
  },

  loadNextConcept: async (courseId) => {
    const next = await api.adaptive.getNextConcept(courseId);
    set({ nextConcept: next });
  },

  loadReviewQueue: async (courseId) => {
    const queue = await api.adaptive.getReviewQueue(courseId);
    set({ reviewQueue: queue });
  },

  loadAnalytics: async (courseId) => {
    set({ loadingAnalytics: true });
    try {
      const data = await api.adaptive.getStudentAnalytics(courseId);
      set({ analytics: data });
    } finally {
      set({ loadingAnalytics: false });
    }
  },

  loadRecommendations: async (courseId, conceptId) => {
    const { recommendations } = await api.adaptive.getRecommendations(courseId, conceptId);
    set({ recommendations });
  },

  recordResponse: async (params) => {
    const result = await api.adaptive.recordResponse(params);
    // Refresh knowledge map quietly
    const { knowledgeMap } = get();
    if (knowledgeMap) {
      get().loadKnowledgeMap(params.courseId).catch(() => {});
    }
    return result;
  },

  startAdaptiveQuiz: async (courseId) => {
    set({ loadingQuiz: true, quizResult: null });
    try {
      const { session, nextItem } = await api.adaptive.startQuiz(courseId);
      set({ quizSession: session, currentQuizItem: nextItem });
    } finally {
      set({ loadingQuiz: false });
    }
  },

  submitQuizAnswer: async (questionId, correct) => {
    const { quizSession } = get();
    if (!quizSession) return;

    const { session, next } = await api.adaptive.submitQuizAnswer(
      quizSession.sessionId, questionId, correct,
    );

    // Check if quiz completed
    if ('ability' in next) {
      set({ quizSession: null, currentQuizItem: null, quizResult: next as QuizCompleteResult });
    } else {
      set({
        quizSession:     session as AdaptiveQuizSession,
        currentQuizItem: next as NextQuizItem,
      });
    }
  },

  abandonQuiz: () => {
    set({ quizSession: null, currentQuizItem: null, quizResult: null });
  },

  resetLeech: async (conceptId) => {
    await api.adaptive.resetLeech(conceptId);
  },

  seedIRTParams: async (courseId) => {
    await api.adaptive.seedIRT(courseId);
  },

  inferPrerequisites: async (courseId) => {
    await api.adaptive.inferPrerequisites(courseId);
  },

  submitSRReview: async (params) => {
    await api.adaptive.submitSRReview(params);
    // Reload review queue
    get().loadReviewQueue(params.courseId).catch(() => {});
  },
}));
