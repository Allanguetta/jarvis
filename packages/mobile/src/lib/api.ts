const API_URL_DEFAULT = 'http://localhost:3001';
let apiUrl = API_URL_DEFAULT;
let authTokenGetter: (() => Promise<string | null>) | null = null;

export function setAuthTokenGetter(getter: (() => Promise<string | null>) | null) {
  authTokenGetter = getter;
}

export function setApiUrl(url: string) {
  apiUrl = url;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authTokenGetter) {
    const token = await authTokenGetter();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
  });
  if (!res.ok) throw new Error(await res.text().catch(() => res.statusText));
  return res.json();
}

export const api = {
  // Courses
  getCourses: () => request<any[]>('/api/courses'),
  getCourse: (id: string) => request<any>(`/api/courses/${id}`),
  deleteCourse: (id: string) => request<any>(`/api/courses/${id}`, { method: 'DELETE' }),

  // Explore
  exploreCourses: (params: { q?: string; level?: string; sort?: string; page?: number }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.level) sp.set('level', params.level);
    if (params.sort) sp.set('sort', params.sort);
    if (params.page) sp.set('page', String(params.page));
    return request<{ courses: any[]; total: number }>(`/api/courses/explore?${sp}`);
  },
  enrollCourse: (courseId: string, shareCode: string) =>
    request<any>(`/api/courses/join/${shareCode}`, { method: 'POST' }),

  // Study
  getTopicConcepts: (topicId: string) => request<any>(`/api/study/topic/${topicId}/concepts`),
  getLesson: (conceptId: string) => request<any>(`/api/study/lesson/${conceptId}`),
  completeLesson: (data: { conceptId: string; courseId: string; topicId: string; quizScore?: number }) =>
    request<any>('/api/study/complete-lesson', { method: 'POST', body: JSON.stringify(data) }),
  getConceptQuiz: (conceptId: string) =>
    request<{ questions: any[] }>(`/api/study/concept-quiz/${conceptId}`),
  submitAnswer: (data: { questionId: string; answer: string; conceptId: string; courseId: string }) =>
    request<any>('/api/study/submit-answer', { method: 'POST', body: JSON.stringify(data) }),
  startSession: (courseId: string, type: string) =>
    request<{ sessionId: string }>('/api/study/start-session', {
      method: 'POST',
      body: JSON.stringify({ courseId, sessionType: type }),
    }),
  endSession: (sessionId: string) =>
    request<any>('/api/study/end-session', { method: 'POST', body: JSON.stringify({ sessionId }) }),
  getDiagram: (conceptId: string) => request<any>(`/api/study/diagram/${conceptId}`),

  // Progress
  getStats: () => request<any>('/api/progress/stats'),
  getProfile: () => request<any>('/api/progress/profile'),
  getCourseProgress: (id: string) => request<any>(`/api/progress/course/${id}`),
  getXPHistory: (limit?: number) => request<any[]>(`/api/progress/xp-history?limit=${limit || 20}`),

  // Notes
  getNotes: (courseId?: string) =>
    request<any[]>(courseId ? `/api/notes?courseId=${courseId}` : '/api/notes'),
  getNote: (conceptId: string) => request<any>(`/api/notes/lesson/${conceptId}`),
  generateNote: (conceptId: string, courseId: string) =>
    request<any>('/api/notes/generate', { method: 'POST', body: JSON.stringify({ conceptId, courseId }) }),

  // Lesson Chat (AI Tutor)
  getLessonChat: (conceptId: string) =>
    request<{ messages: any[] }>(`/api/lessons/${conceptId}/chat`),
  postLessonChat: (conceptId: string, message: string, mode?: string) =>
    request<any>(`/api/lessons/${conceptId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message, mode }),
    }),

  // Study Chat (course-wide)
  postStudyChat: (courseId: string, message: string, history?: Array<{ role: string; content: string }>) =>
    request<any>('/api/study/chat', {
      method: 'POST',
      body: JSON.stringify({ courseId, message, history }),
    }),

  // Discussions
  getDiscussions: (conceptId: string) =>
    request<{ discussions: any[] }>(`/api/lessons/${conceptId}/discussions`),
  postDiscussion: (conceptId: string, content: string, parentId?: string) =>
    request<any>(`/api/lessons/${conceptId}/discussions`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    }),

  // Exercises
  getConceptExercises: (conceptId: string) =>
    request<{ exercises: any[] }>(`/api/exercises/concept/${conceptId}`),
  getTopicExercises: (topicId: string) =>
    request<{ results: any[] }>(`/api/exercises/topic/${topicId}`),
  completeExercise: (data: { conceptId: string; courseId: string; exerciseId: string; passed: boolean; finalScore: number; maxScore: number }) =>
    request<any>('/api/exercises/complete', { method: 'POST', body: JSON.stringify(data) }),

  // Teach-Back
  getTeachBackAttempts: (conceptId: string) =>
    request<{ attempts: any[] }>(`/api/lessons/${conceptId}/teach-back`),
  submitTeachBack: (conceptId: string, explanation: string) =>
    request<any>(`/api/lessons/${conceptId}/teach-back`, {
      method: 'POST',
      body: JSON.stringify({ explanation }),
    }),

  // Retrieval Practice
  generateRetrieval: (topicId: string) =>
    request<{ promptSet: any; sessionId: string }>(`/api/retrieval/generate/${topicId}`, { method: 'POST' }),
  evaluateRetrieval: (sessionId: string, responses: Array<{ promptId: string; text: string }>) =>
    request<any>('/api/retrieval/evaluate', {
      method: 'POST',
      body: JSON.stringify({ sessionId, responses }),
    }),

  // Adaptive / Spaced Repetition
  getReviewQueue: (courseId: string) =>
    request<any>(`/api/adaptive/review-queue/${courseId}`),
  getKnowledgeMap: (courseId: string) =>
    request<any>(`/api/adaptive/knowledge-map/${courseId}`),
  recordSRReview: (conceptId: string, courseId: string, quality: number) =>
    request<any>('/api/adaptive/sr/review', {
      method: 'POST',
      body: JSON.stringify({ conceptId, courseId, quality }),
    }),
  getStudentAnalytics: (courseId: string) =>
    request<any>(`/api/adaptive/analytics/student/${courseId}`),
  getRecommendations: (courseId: string, conceptId: string) =>
    request<any>(`/api/adaptive/recommendations/${courseId}/${conceptId}`),

  // Attention / Focus
  getAttentionSettings: () => request<any>('/api/attention/settings'),
  updateAttentionSettings: (settings: Record<string, any>) =>
    request<any>('/api/attention/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  // Connections
  getConceptConnections: (conceptId: string) =>
    request<any>(`/api/lessons/${conceptId}/connections`),

  // Course creation
  createCourse: (data: { title?: string; topic?: string; documentIds?: string[]; youtubeUrls?: string[]; deadline?: string; dailyMinutes?: number }) =>
    request<any>('/api/courses', { method: 'POST', body: JSON.stringify(data) }),
  getCourseStatus: (courseId: string) =>
    request<any>(`/api/courses/${courseId}/status`),

  // Documents
  getDocuments: () => request<any[]>('/api/documents'),
  searchDocuments: (query: string) =>
    request<any>(`/api/documents/search?q=${encodeURIComponent(query)}`),
};
