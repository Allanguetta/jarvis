import { create } from 'zustand';
import { api } from '@/lib/api';

interface CourseStore {
  courses: any[];
  loading: boolean;
  error: string | null;
  fetchCourses: () => Promise<void>;
  loadCourse: (id: string) => Promise<any>;
}

export const useCourseStore = create<CourseStore>((set) => ({
  courses: [],
  loading: false,
  error: null,

  fetchCourses: async () => {
    set({ loading: true, error: null });
    try {
      const courses = await api.getCourses();
      set({ courses, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  loadCourse: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const course = await api.getCourse(id);
      set({ loading: false });
      return course;
    } catch (e: any) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },
}));
