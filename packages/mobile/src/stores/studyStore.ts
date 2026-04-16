import { create } from 'zustand';
import { api } from '@/lib/api';

interface StudyStore {
  concepts: any[];
  activeConcept: any | null;
  loading: boolean;
  loadTopicConcepts: (topicId: string) => Promise<void>;
  loadLesson: (conceptId: string) => Promise<void>;
  completeLesson: (data: { conceptId: string; courseId: string; topicId: string; quizScore?: number }) => Promise<void>;
}

export const useStudyStore = create<StudyStore>((set) => ({
  concepts: [],
  activeConcept: null,
  loading: false,

  loadTopicConcepts: async (topicId: string) => {
    set({ loading: true });
    try {
      const concepts = await api.getTopicConcepts(topicId);
      set({ concepts, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  loadLesson: async (conceptId: string) => {
    set({ loading: true });
    try {
      const lesson = await api.getLesson(conceptId);
      set({ activeConcept: lesson, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  completeLesson: async (data) => {
    await api.completeLesson(data);
  },
}));
