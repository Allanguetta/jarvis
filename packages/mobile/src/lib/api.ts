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
};
