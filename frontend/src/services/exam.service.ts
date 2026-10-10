/**
 * EXAM SERVICE — Mock version for ui-demo branch
 */
import type { Exam, ExamType } from '../types/exam.types';
import { MOCK_EXAMS, MOCK_TEACHER_USER, MOCK_COURSES, delay } from './mock-data';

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
    await delay();
    let result = [...MOCK_EXAMS];
    if (params?.course_id) result = result.filter(e => e.course_id === params.course_id);
    if (params?.status) result = result.filter(e => e.status === params.status);
    return result;
  },

  async getAvailableForStudent(): Promise<Exam[]> {
    await delay();
    return MOCK_EXAMS.filter(e => e.status === 'published');
  },

  async getById(id: number): Promise<Exam> {
    await delay();
    const exam = MOCK_EXAMS.find(e => e.id === id) ?? MOCK_EXAMS[0];
    // Attach mock questions for detail view
    return {
      ...exam,
      questions: (await import('./mock-data')).MOCK_QUESTIONS.filter(q => q.exam_id === id),
      attempts: (await import('./mock-data')).MOCK_ATTEMPTS.filter(a => a.exam_id === id),
    };
  },

  async create(data: CreateExamPayload): Promise<Exam> {
    await delay(200);
    const course = MOCK_COURSES.find(c => c.id === data.course_id);
    const newExam: Exam = {
      id: MOCK_EXAMS.length + 1,
      created_by: MOCK_TEACHER_USER.id,
      status: 'draft',
      questions_count: 0,
      attempts_count: 0,
      course,
      creator: MOCK_TEACHER_USER,
      created_at: new Date().toISOString(),
      ...data,
    };
    MOCK_EXAMS.push(newExam);
    return newExam;
  },

  async update(id: number, data: Partial<CreateExamPayload>): Promise<Exam> {
    await delay(200);
    const idx = MOCK_EXAMS.findIndex(e => e.id === id);
    if (idx !== -1) Object.assign(MOCK_EXAMS[idx], data);
    return MOCK_EXAMS[idx] ?? MOCK_EXAMS[0];
  },

  async publish(id: number): Promise<Exam> {
    await delay(200);
    const idx = MOCK_EXAMS.findIndex(e => e.id === id);
    if (idx !== -1) MOCK_EXAMS[idx].status = 'published';
    return MOCK_EXAMS[idx] ?? MOCK_EXAMS[0];
  },

  async unpublish(id: number): Promise<Exam> {
    await delay(200);
    const idx = MOCK_EXAMS.findIndex(e => e.id === id);
    if (idx !== -1) MOCK_EXAMS[idx].status = 'draft';
    return MOCK_EXAMS[idx] ?? MOCK_EXAMS[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Exam deleted successfully.' };
  },
};
