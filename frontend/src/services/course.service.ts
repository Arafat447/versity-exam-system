/**
 * COURSE SERVICE — Mock version for ui-demo branch
 */
import type { Course } from '../types/exam.types';
import { MOCK_COURSES, delay } from './mock-data';

export interface CreateCoursePayload {
  department_id: number;
  teacher_id?: number;
  code: string;
  name: string;
  credit_hours: number;
  semester: string;
}

export const courseService = {
  async getAll(params?: { department_id?: number; teacher_id?: number }): Promise<Course[]> {
    await delay();
    let result = [...MOCK_COURSES];
    if (params?.department_id) result = result.filter(c => c.department_id === params.department_id);
    if (params?.teacher_id) result = result.filter(c => c.teacher_id === params.teacher_id);
    return result;
  },

  async getById(id: number): Promise<Course> {
    await delay();
    return MOCK_COURSES.find(c => c.id === id) ?? MOCK_COURSES[0];
  },

  async create(data: CreateCoursePayload): Promise<Course> {
    await delay(200);
    const newCourse: Course = {
      id: MOCK_COURSES.length + 1,
      ...data,
      exams_count: 0,
    };
    MOCK_COURSES.push(newCourse);
    return newCourse;
  },

  async update(id: number, data: Partial<CreateCoursePayload>): Promise<Course> {
    await delay(200);
    const idx = MOCK_COURSES.findIndex(c => c.id === id);
    if (idx !== -1) Object.assign(MOCK_COURSES[idx], data);
    return MOCK_COURSES[idx] ?? MOCK_COURSES[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Course deleted successfully.' };
  },
};
