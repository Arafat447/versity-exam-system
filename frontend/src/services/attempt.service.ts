import api from './api';
import type { ExamAttempt } from '../types/exam.types';

export const attemptService = {
  async startAttempt(examId: number): Promise<ExamAttempt> {
    const response = await api.post(`/exams/${examId}/attempt`);
    return response.data;
  },

  async getAttempt(attemptId: number): Promise<ExamAttempt> {
    const response = await api.get(`/attempts/${attemptId}`);
    return response.data;
  },

  async saveAnswer(attemptId: number, data: {
    question_id: number;
    selected_option_id?: number | null;
    written_answer?: string | null;
  }): Promise<{ message: string }> {
    const response = await api.post(`/attempts/${attemptId}/answer`, data);
    return response.data;
  },

  async submitAttempt(attemptId: number): Promise<ExamAttempt> {
    const response = await api.post(`/attempts/${attemptId}/submit`);
    return response.data.attempt ?? response.data;
  },

  async evaluateWritten(attemptId: number, evaluations: { question_id: number; marks_obtained: number; feedback?: string }[]): Promise<{ message: string; attempt: ExamAttempt }> {
    const response = await api.post(`/attempts/${attemptId}/evaluate`, { evaluations });
    return response.data;
  },
};
