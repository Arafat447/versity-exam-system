/**
 * QUESTION SERVICE — Mock version for ui-demo branch
 */
import type { Question, QuestionOption } from '../types/exam.types';
import { MOCK_QUESTIONS, delay } from './mock-data';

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
    await delay();
    return MOCK_QUESTIONS.filter(q => q.exam_id === examId);
  },

  async create(data: CreateQuestionPayload): Promise<Question> {
    await delay(200);
    const existing = MOCK_QUESTIONS.filter(q => q.exam_id === data.exam_id);
    const newQuestion: Question = {
      id: MOCK_QUESTIONS.length + 1,
      order: data.order ?? existing.length + 1,
      ...data,
    };
    MOCK_QUESTIONS.push(newQuestion);
    return newQuestion;
  },

  async update(id: number, data: Partial<CreateQuestionPayload>): Promise<Question> {
    await delay(200);
    const idx = MOCK_QUESTIONS.findIndex(q => q.id === id);
    if (idx !== -1) Object.assign(MOCK_QUESTIONS[idx], data);
    return MOCK_QUESTIONS[idx] ?? MOCK_QUESTIONS[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Question deleted successfully.' };
  },
};
