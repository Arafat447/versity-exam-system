import api from './api';
import type { Result } from '../types/exam.types';

export const resultService = {
  async getStudentResults(): Promise<Result[]> {
    const response = await api.get('/student/results');
    return response.data;
  },

  async getResultById(id: number): Promise<Result> {
    const response = await api.get(`/results/${id}`);
    return response.data;
  },

  async getExamResults(examId: number): Promise<Result[]> {
    const response = await api.get(`/exams/${examId}/results`);
    return response.data;
  },

  async publishExamResults(examId: number): Promise<{ message: string; published_count: number }> {
    const response = await api.post(`/exams/${examId}/publish-results`);
    return response.data;
  },

  async unpublishExamResults(examId: number): Promise<{ message: string; unpublished_count: number }> {
    const response = await api.post(`/exams/${examId}/unpublish-results`);
    return response.data;
  },
};
