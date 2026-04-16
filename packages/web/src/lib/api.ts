import type {
  Document, Session, SessionWithMessages, Memory, MemoryType, SearchResult,
  CanvasData, CanvasNodeData, KGEntity, KGSubgraph, KGEntityType, MagicNote,
} from '@jarvis/shared';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Auth token getter — set by AuthProvider
let authTokenGetter: (() => Promise<string | null>) | null = null;

export function setAuthTokenGetter(getter: (() => Promise<string | null>) | null) {
  authTokenGetter = getter;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  if (!authTokenGetter) return {};
  try {
    const token = await authTokenGetter();
    if (token) return { Authorization: `Bearer ${token}` };
  } catch { /* auth not available */ }
  return {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const method = options?.method?.toUpperCase() || 'GET';
  const hasBody = options?.body !== undefined;
  const headers: Record<string, string> = { ...authHeaders };
  if (hasBody) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  // ==================== Sessions ====================
  createSession: (title?: string) =>
    request<Session>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  listSessions: (limit?: number) =>
    request<{ sessions: Session[] }>(`/api/sessions${limit ? `?limit=${limit}` : ''}`),

  getSession: (id: string) =>
    request<SessionWithMessages>(`/api/sessions/${id}`),

  deleteSession: (id: string) =>
    request<{ success: boolean }>(`/api/sessions/${id}`, { method: 'DELETE' }),

  // ==================== Chat ====================
  chatStream: async (message: string, sessionId?: string, history?: Array<{ role: string; content: string }>) => {
    const authHeaders = await getAuthHeaders();
    return fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ message, sessionId, history }),
    });
  },

  // ==================== Memory ====================
  listMemories: (type?: MemoryType) =>
    request<{ memories: Memory[] }>(`/api/memories${type ? `?type=${type}` : ''}`),

  storeMemory: (content: string, memoryType: MemoryType, metadata?: Record<string, unknown>) =>
    request<{ id: string }>('/api/memories', {
      method: 'POST',
      body: JSON.stringify({ content, memoryType, metadata }),
    }),

  deleteMemory: (id: string) =>
    request<{ success: boolean }>(`/api/memories/${id}`, { method: 'DELETE' }),

  // ==================== Search ====================
  search: (query: string, sources?: ('web' | 'memory' | 'document')[]) =>
    request<{ results: SearchResult[] }>('/api/search', {
      method: 'POST',
      body: JSON.stringify({ query, sources }),
    }),

  // ==================== Documents ====================
  uploadDocument: async (file: File): Promise<{ document: Document }> => {
    const authHeaders = await getAuthHeaders();
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/api/documents/upload`, {
      method: 'POST',
      headers: { ...authHeaders },
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { error?: string }).error || `Upload failed: ${res.status}`);
    }
    return res.json();
  },

  getDocuments: () => request<{ documents: Document[] }>('/api/documents'),
  deleteDocument: (id: string) =>
    request<{ success: boolean }>(`/api/documents/${id}`, { method: 'DELETE' }),

  // ==================== Canvas ====================
  getCanvas: (id: string) =>
    request<{ canvas: CanvasData }>(`/api/canvas/${id}`),

  getSessionCanvases: (sessionId: string) =>
    request<{ canvases: CanvasData[] }>(`/api/canvas/session/${sessionId}`),

  updateNodePosition: (canvasId: string, nodeId: string, x: number, y: number) =>
    request<{ success: boolean }>(`/api/canvas/${canvasId}/nodes/${nodeId}/position`, {
      method: 'PATCH',
      body: JSON.stringify({ x, y }),
    }),

  addNode: (canvasId: string, node: CanvasNodeData) =>
    request<{ node: CanvasNodeData }>(`/api/canvas/${canvasId}/nodes`, {
      method: 'POST',
      body: JSON.stringify(node),
    }),

  deleteCanvas: (id: string) =>
    request<{ success: boolean }>(`/api/canvas/${id}`, { method: 'DELETE' }),

  // ==================== Knowledge Graph ====================
  getKnowledgeGraph: (limit?: number) =>
    request<KGSubgraph>(`/api/knowledge-graph${limit ? `?limit=${limit}` : ''}`),

  getKGStats: () =>
    request<{ total_entities: number; total_relationships: number; by_type: Record<string, number> }>('/api/knowledge-graph/stats'),

  getEntityNeighbors: (entityId: string, depth = 1) =>
    request<KGSubgraph>(`/api/knowledge-graph/entities/${entityId}/neighbors?depth=${depth}`),

  getEntitySources: (entityId: string) =>
    request<{ sources: Array<{ session_id: string; message_id: string; excerpt: string; created_at: string }> }>(`/api/knowledge-graph/entities/${entityId}/sources`),

  searchKnowledgeGraph: (query: string) =>
    request<{ entities: KGEntity[] }>('/api/knowledge-graph/search', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  updateKGEntity: (id: string, data: { name?: string; description?: string; entity_type?: KGEntityType }) =>
    request<{ entity: KGEntity }>(`/api/knowledge-graph/entities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteKGEntity: (id: string) =>
    request<{ success: boolean }>(`/api/knowledge-graph/entities/${id}`, { method: 'DELETE' }),

  deleteKGRelationship: (id: string) =>
    request<{ success: boolean }>(`/api/knowledge-graph/relationships/${id}`, { method: 'DELETE' }),

  // ==================== Learning ====================
  createCourse: (data: { topic?: string; title?: string; documentIds?: string[]; youtubeUrls?: string[] }) =>
    request<{ id: string; status: string }>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listCourses: () =>
    request<any[]>('/api/courses'),

  getCourse: (id: string) =>
    request<any>(`/api/courses/${id}`),

  deleteCourse: (id: string) =>
    request<{ success: boolean }>(`/api/courses/${id}`, { method: 'DELETE' }),

  getTopicConcepts: (topicId: string) =>
    request<{ concepts: any[] }>(`/api/study/topic/${topicId}/concepts`),

  getKnowledgeCards: (courseId?: string, q?: string) =>
    request<{ cards: any[]; total: number }>(`/api/study/knowledge-cards?${courseId ? `courseId=${courseId}&` : ''}${q ? `q=${encodeURIComponent(q)}` : ''}`),

  getLesson: (conceptId: string) =>
    request<any>(`/api/study/lesson/${conceptId}`),

  getLessonDiagram: (conceptId: string) =>
    request<{ diagram: { nodes: any[]; edges: any[] } | null }>(`/api/study/diagram/${conceptId}`),

  getQuiz: (topicId: string) =>
    request<any>(`/api/study/quiz/${topicId}`),

  submitAnswer: (data: { questionId: string; answer: string; sessionId: string; conceptId: string }) =>
    request<any>('/api/study/submit-answer', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  startStudySession: (courseId: string, sessionType: string) =>
    request<{ sessionId: string }>('/api/study/start-session', {
      method: 'POST',
      body: JSON.stringify({ courseId, sessionType }),
    }),

  studyChatStream: async (courseId: string, message: string, history?: Array<{ role: string; content: string }>) => {
    const authHeaders = await getAuthHeaders();
    return fetch(`${BASE_URL}/api/study/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ courseId, message, history }),
    });
  },

  getProgress: () =>
    request<any>('/api/progress/profile'),

  getCourseProgress: (courseId: string) =>
    request<any>(`/api/progress/course/${courseId}`),

  getProgressStats: () =>
    request<any>('/api/progress/stats'),

  // ==================== Lesson Completion ====================
  completeLesson: (data: { conceptId: string; quizScore?: number; quizAnswers?: any }) =>
    request<{ success: boolean; completedInTopic: number }>('/api/study/complete-lesson', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getConceptQuiz: (conceptId: string) =>
    request<{ questions: any[]; source: string }>(`/api/study/concept-quiz/${conceptId}`),

  // ==================== Course Sharing ====================
  shareCourse: (courseId: string) =>
    request<{ shareCode: string }>(`/api/courses/${courseId}/share`, { method: 'POST' }),

  joinCourse: (code: string) =>
    request<any>(`/api/courses/join/${code}`),

  getCourseMembers: (courseId: string) =>
    request<{ members: any[] }>(`/api/courses/${courseId}/members`),

  // ==================== Course Discovery ====================
  exploreCourses: (params: { q?: string; level?: string; sort?: string; page?: number }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.level) sp.set('level', params.level);
    if (params.sort) sp.set('sort', params.sort);
    if (params.page) sp.set('page', String(params.page));
    return request<{ courses: any[]; total: number }>(`/api/courses/explore?${sp.toString()}`);
  },

  searchPublicCourses: (q: string) =>
    request<any[]>(`/api/courses/search-public?q=${encodeURIComponent(q)}&limit=5`),

  enrollInCourse: (courseId: string) =>
    request<any>(`/api/courses/${courseId}/enroll`, { method: 'POST' }),

  toggleCourseVisibility: (courseId: string, isPublic: boolean) =>
    request<{ success: boolean }>(`/api/courses/${courseId}/visibility`, {
      method: 'PATCH',
      body: JSON.stringify({ is_public: isPublic }),
    }),

  // ==================== Retrieval Practice ====================
  generateRetrievalPrompts: (topicId: string) =>
    request<{ promptSet: any; sessionId: string }>(`/api/retrieval/generate/${topicId}`, { method: 'POST' }),

  evaluateRetrieval: (sessionId: string, responses: Array<{ promptId: string; text: string }>) =>
    request<{ evaluations: any[]; totalCoverage: number; xpEarned: number }>('/api/retrieval/evaluate', {
      method: 'POST',
      body: JSON.stringify({ sessionId, responses }),
    }),

  getDueRetrievalSessions: (courseId?: string, limit?: number) =>
    request<any[]>(`/api/retrieval/due?${courseId ? `courseId=${courseId}&` : ''}limit=${limit || 20}`),

  getRetrievalStats: (courseId?: string) =>
    request<{ totalSessions: number; avgCoverage: number; dueCount: number }>(
      `/api/retrieval/stats${courseId ? `?courseId=${courseId}` : ''}`
    ),

  // ==================== Lesson Chat ====================
  getLessonChatHistory: (conceptId: string) =>
    request<{ messages: any[] }>(`/api/lessons/${conceptId}/chat`),

  clearLessonChat: (conceptId: string) =>
    request<{ success: boolean }>(`/api/lessons/${conceptId}/chat`, { method: 'DELETE' }),

  getLessonChatSuggestions: (conceptId: string) =>
    request<{ suggestions: string[] }>(`/api/lessons/${conceptId}/chat/suggestions`),

  lessonChatStream: async (conceptId: string, message: string, highlightedText?: string, mode?: 'direct' | 'socratic') => {
    const authHeaders = await getAuthHeaders();
    return fetch(`${BASE_URL}/api/lessons/${conceptId}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ message, highlightedText, mode }),
    });
  },

  // ==================== Teach Back ====================
  submitTeachBack: (conceptId: string, explanation: string) =>
    request<any>(`/api/lessons/${conceptId}/teach-back`, {
      method: 'POST',
      body: JSON.stringify({ explanation }),
    }),

  getTeachBackHistory: (conceptId: string) =>
    request<{ attempts: any[] }>(`/api/lessons/${conceptId}/teach-back`),

  // ==================== Attention Protection ====================
  getAttentionSettings: () =>
    request<any>('/api/attention/settings'),

  updateAttentionSettings: (data: { session_limit_minutes?: number; break_duration_minutes?: number; daily_limit_minutes?: number }) =>
    request<any>('/api/attention/settings', { method: 'PATCH', body: JSON.stringify(data) }),

  attentionHeartbeat: () =>
    request<{ shouldBreak: boolean; shouldStop: boolean; activeMinutesToday: number; sessionMinutes: number }>('/api/attention/heartbeat', { method: 'POST' }),

  attentionBreakTaken: () =>
    request<{ success: boolean }>('/api/attention/break-taken', { method: 'POST' }),

  getAttentionReport: () =>
    request<any>('/api/attention/report'),

  // ==================== Connection Bridge ====================
  getLessonConnections: (conceptId: string) =>
    request<{ buildingOn: any[]; leadsTo: any[]; crossLinks: any[] }>(`/api/lessons/${conceptId}/connections`),

  // ==================== Discussions ====================
  getDiscussions: (conceptId: string) =>
    request<{ discussions: any[] }>(`/api/lessons/${conceptId}/discussions`),

  postDiscussion: (conceptId: string, content: string, parentId?: string) =>
    request<any>(`/api/lessons/${conceptId}/discussions`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    }),

  // ==================== Admin ====================
  adminCheck: () =>
    request<{ isAdmin: boolean }>('/api/admin/check'),

  // Dashboard
  adminGetStats: () =>
    request<{ totalUsers: number; totalCourses: number; activeLearners: number; totalStudyHours: number }>('/api/admin/stats'),

  adminGetActivity: (limit?: number) =>
    request<any[]>(`/api/admin/activity?limit=${limit || 10}`),

  // Users
  adminListUsers: (params: { search?: string; page?: number; limit?: number }) =>
    request<{ users: any[]; total: number }>(`/api/admin/users?search=${encodeURIComponent(params.search || '')}&page=${params.page || 1}&limit=${params.limit || 20}`),

  adminGetUser: (userId: string) =>
    request<any>(`/api/admin/users/${userId}`),

  adminResetUserProgress: (userId: string, courseId?: string) =>
    request<{ success: boolean }>(`/api/admin/users/${userId}/reset-progress`, {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    }),

  // Courses
  adminListCourses: () =>
    request<any[]>('/api/admin/courses'),

  adminGetCourseDetail: (courseId: string) =>
    request<any>(`/api/admin/courses/${courseId}`),

  adminUpdateCourse: (courseId: string, data: any) =>
    request<any>(`/api/admin/courses/${courseId}`, { method: 'PUT', body: JSON.stringify(data) }),

  adminUpdateLesson: (courseId: string, lessonId: string, data: any) =>
    request<any>(`/api/admin/courses/${courseId}/lessons/${lessonId}`, { method: 'PUT', body: JSON.stringify(data) }),

  adminReorderSections: (courseId: string, sectionIds: string[]) =>
    request<{ success: boolean }>(`/api/admin/courses/${courseId}/sections/reorder`, {
      method: 'POST',
      body: JSON.stringify({ sectionIds }),
    }),

  adminGenerateCourse: (data: { topic: string; level: string; goals: string }) =>
    request<{ courseId: string; status: string }>('/api/admin/courses/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  adminGetCourseStatus: (courseId: string) =>
    request<{ status: string; total_concepts: number; section_count: number; lesson_count: number }>(`/api/admin/courses/${courseId}/status`),

  adminImportCourse: (data: any) =>
    request<{ id: string; title: string; sectionCount: number; lessonCount: number }>('/api/admin/courses/import', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  adminPublishCourse: (id: string) =>
    request<{ success: boolean }>(`/api/admin/courses/${id}/publish`, { method: 'POST' }),

  adminDeleteCourse: (id: string) =>
    request<{ success: boolean }>(`/api/admin/courses/${id}`, { method: 'DELETE' }),

  // Analytics
  adminGetAnalyticsOverview: () =>
    request<any>('/api/admin/analytics/overview'),

  adminGetStrugglingConcepts: () =>
    request<any[]>('/api/admin/analytics/struggling'),

  // ==================== Adaptive Engine ====================
  adaptive: {
    getKnowledgeMap: (courseId: string) =>
      request<any>(`/api/adaptive/knowledge-map/${courseId}`),

    getNextConcept: (courseId: string) =>
      request<any>(`/api/adaptive/next/${courseId}`),

    getReviewQueue: (courseId: string) =>
      request<any>(`/api/adaptive/review-queue/${courseId}`),

    getStudentAnalytics: (courseId: string) =>
      request<any>(`/api/adaptive/analytics/student/${courseId}`),

    getClassAnalytics: (courseId: string) =>
      request<any>(`/api/adaptive/analytics/class/${courseId}`),

    getRecommendations: (courseId: string, conceptId: string) =>
      request<any>(`/api/adaptive/recommendations/${courseId}/${conceptId}`),

    recordResponse: (data: { conceptId: string; courseId: string; correct: boolean; questionId?: string }) =>
      request<any>('/api/adaptive/response', { method: 'POST', body: JSON.stringify(data) }),

    startQuiz: (courseId: string) =>
      request<any>('/api/adaptive/quiz/start', { method: 'POST', body: JSON.stringify({ courseId }) }),

    submitQuizAnswer: (sessionId: string, questionId: string, correct: boolean) =>
      request<any>(`/api/adaptive/quiz/${sessionId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ questionId, correct }),
      }),

    getQuizSession: (sessionId: string) =>
      request<any>(`/api/adaptive/quiz/${sessionId}`),

    submitSRReview: (data: { conceptId: string; courseId: string; correct: boolean; confidence?: string }) =>
      request<any>('/api/adaptive/sr/review', { method: 'POST', body: JSON.stringify(data) }),

    resetLeech: (conceptId: string) =>
      request<any>(`/api/adaptive/leeches/${conceptId}/reset`, { method: 'POST' }),

    seedIRT: (courseId: string) =>
      request<any>(`/api/adaptive/irt/seed/${courseId}`, { method: 'POST' }),

    inferPrerequisites: (courseId: string) =>
      request<any>(`/api/adaptive/prerequisites/infer/${courseId}`, { method: 'POST' }),

    setPrerequisites: (data: { courseId: string; conceptId: string; prerequisiteIds: string[] }) =>
      request<any>('/api/adaptive/prerequisites', { method: 'POST', body: JSON.stringify(data) }),
  },

  // ==================== Magic Notes ====================
  generateNote: (lessonId: string) =>
    request<MagicNote>(`/api/notes/generate/${lessonId}`, { method: 'POST' }),

  getNotes: (courseId?: string) =>
    request<MagicNote[]>(`/api/notes${courseId ? `?courseId=${courseId}` : ''}`),

  getLessonNote: (lessonId: string) =>
    request<MagicNote>(`/api/notes/lesson/${lessonId}`),

  searchNotes: (q: string) =>
    request<MagicNote[]>(`/api/notes/search?q=${encodeURIComponent(q)}`),

  updateNote: (noteId: string, data: { annotations?: string; review_flagged?: boolean }) =>
    request<MagicNote>(`/api/notes/${noteId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  exportNote: (noteId: string) =>
    `${BASE_URL}/api/notes/${noteId}/export`,

  // ==================== Exercises ====================
  getConceptExercises: (conceptId: string) =>
    request<{ exercises: any[] }>(`/api/exercises/concept/${conceptId}`),

  getTopicExercises: (topicId: string) =>
    request<{ results: Array<{ conceptId: string; conceptTitle: string; exercises: any[] }> }>(`/api/exercises/topic/${topicId}`),

  completeExercise: (data: { conceptId: string; courseId: string; exerciseId: string; passed: boolean; finalScore: number; maxScore: number }) =>
    request<{ xpEarned: number; passed: boolean; masteryDelta: number }>('/api/exercises/complete', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
