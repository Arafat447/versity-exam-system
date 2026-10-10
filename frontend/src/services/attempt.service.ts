/**
 * ATTEMPT SERVICE — Mock version for ui-demo branch
 */
import type { ExamAttempt } from '../types/exam.types';
import { MOCK_ATTEMPTS, MOCK_EXAMS, MOCK_STUDENTS, MOCK_QUESTIONS, delay } from './mock-data';

export const attemptService = {
  async startAttempt(examId: number): Promise<ExamAttempt> {
    await delay(300);
    const exam = MOCK_EXAMS.find(e => e.id === examId) ?? MOCK_EXAMS[0];
    const attempt: ExamAttempt = {
      id: 99,
      exam_id: examId,
      student_id: 1,
      started_at: new Date().toISOString(),
      status: 'in_progress',
      exam: {
        ...exam,
        questions: MOCK_QUESTIONS.filter(q => q.exam_id === examId).length > 0
          ? MOCK_QUESTIONS.filter(q => q.exam_id === examId)
          : MOCK_QUESTIONS, // fallback to all questions for demo
      },
      student: MOCK_STUDENTS[0],
    };
    return attempt;
  },

  async getAttempt(attemptId: number): Promise<ExamAttempt> {
    await delay();
    const attempt = MOCK_ATTEMPTS.find(a => a.id === attemptId) ?? MOCK_ATTEMPTS[0];
    return {
      ...attempt,
      exam: {
        ...attempt.exam!,
        questions: MOCK_QUESTIONS.filter(q => q.exam_id === attempt.exam_id),
      },
    };
  },

  async saveAnswer(_attemptId: number, _data: {
    question_id: number;
    selected_option_id?: number | null;
    written_answer?: string | null;
  }): Promise<{ message: string }> {
    await delay(50);
    return { message: 'Answer saved.' };
  },

  async submitAttempt(_attemptId: number): Promise<ExamAttempt> {
    await delay(300);
    return {
      ...MOCK_ATTEMPTS[0],
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    };
  },

  async evaluateWritten(_attemptId: number, _evaluations: { question_id: number; marks_obtained: number; feedback?: string }[]): Promise<{ message: string; attempt: ExamAttempt }> {
    await delay(300);
    return {
      message: 'Evaluation saved successfully.',
      attempt: { ...MOCK_ATTEMPTS[0], status: 'evaluated' },
    };
  },
};
