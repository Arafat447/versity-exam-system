import api from './api';
import type { Question, QuestionOption } from '../types/exam.types';

export interface CreateQuestionPayload {
  exam_id: number;
  question_text: string;
  type: 'mcq' | 'true_false' | 'written';
  marks: number;
  difficulty: 'easy' | 'medium' | 'hard';
  order?: number;
  options?: QuestionOption[];
}

export const questionService = {
  async getByExam(examId: number): Promise<Question[]> {
    const response = await api.get(`/exams/${examId}/questions`);
    return response.data;
  },

  async create(data: CreateQuestionPayload): Promise<Question> {
    const response = await api.post(`/exams/${data.exam_id}/questions`, data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateQuestionPayload>): Promise<Question> {
    const response = await api.put(`/questions/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/questions/${id}`);
    return response.data;
  },
};
