/**
 * RESULT SERVICE — Mock version for ui-demo branch
 */
import type { Result } from '../types/exam.types';
import { MOCK_RESULTS, MOCK_ATTEMPTS, MOCK_STUDENTS, delay } from './mock-data';

export const resultService = {
  async getStudentResults(): Promise<Result[]> {
    await delay();
    return [...MOCK_RESULTS];
  },

  async getResultById(id: number): Promise<Result> {
    await delay();
    return MOCK_RESULTS.find(r => r.id === id) ?? MOCK_RESULTS[0];
  },

  async getExamResults(examId: number): Promise<Result[]> {
    await delay();
    // Return results for all students with slight variation for the demo
    return MOCK_STUDENTS.slice(0, 5).map((student, i) => ({
      id: i + 1,
      attempt_id: i + 1,
      student_id: student.id,
      exam_id: examId,
      total_marks: 50,
      obtained_marks: [36, 42, 28, 45, 38][i],
      percentage: [72, 84, 56, 90, 76][i],
      grade: ['B+', 'A', 'C+', 'A+', 'B+'][i],
      grade_point: [3.25, 4.0, 2.5, 4.0, 3.25][i],
      status: ([72, 84, 56, 90, 76][i] >= 40 ? 'pass' : 'fail') as 'pass' | 'fail',
      published_at: new Date().toISOString(),
      student,
      attempt: MOCK_ATTEMPTS[0],
    }));
  },

  async publishExamResults(_examId: number): Promise<{ message: string; published_count: number }> {
    await delay(200);
    return { message: 'Results published successfully.', published_count: 5 };
  },

  async unpublishExamResults(_examId: number): Promise<{ message: string; unpublished_count: number }> {
    await delay(200);
    return { message: 'Results unpublished.', unpublished_count: 5 };
  },
};
