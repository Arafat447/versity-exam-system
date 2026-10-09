import api from './api';
import type { Exam, ExamType } from '../types/exam.types';

export interface CreateExamPayload {
  course_id: number;
  title: string;
  type: ExamType;
  total_marks: number;
  pass_marks: number;
  duration_minutes: number;
  scheduled_at: string;
}

export const examService = {
  async getAll(params?: { course_id?: number; status?: string; teacher_id?: number; my_exams?: number }): Promise<Exam[]> {
    const response = await api.get('/exams', { params });
    return response.data;
  },

  async getAvailableForStudent(): Promise<Exam[]> {
    const response = await api.get('/student/available-exams');
    return response.data;
  },

  async getById(id: number): Promise<Exam> {
    const response = await api.get(`/exams/${id}`);
    return response.data;
  },

  async create(data: CreateExamPayload): Promise<Exam> {
    const response = await api.post('/exams', data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateExamPayload>): Promise<Exam> {
    const response = await api.put(`/exams/${id}`, data);
    return response.data;
  },

  async publish(id: number): Promise<Exam> {
    const response = await api.post(`/exams/${id}/publish`);
    return response.data;
  },

  async unpublish(id: number): Promise<Exam> {
    const response = await api.post(`/exams/${id}/unpublish`);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/exams/${id}`);
    return response.data;
  },
};
