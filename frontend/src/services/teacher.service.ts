/**
 * TEACHER SERVICE — Mock version for ui-demo branch
 */
import type { TeacherProfile } from '../types/exam.types';
import { MOCK_TEACHERS, delay } from './mock-data';

export interface CreateTeacherPayload {
  name: string;
  email: string;
  password?: string;
  department_id: number;
  employee_id: string;
  designation: string;
}

export const teacherService = {
  async getAll(params?: { department_id?: number }): Promise<TeacherProfile[]> {
    await delay();
    if (params?.department_id) {
      return MOCK_TEACHERS.filter(t => t.department_id === params.department_id);
    }
    return [...MOCK_TEACHERS];
  },

  async getById(id: number): Promise<TeacherProfile> {
    await delay();
    return MOCK_TEACHERS.find(t => t.id === id) ?? MOCK_TEACHERS[0];
  },

  async create(data: CreateTeacherPayload): Promise<TeacherProfile> {
    await delay(200);
    const newTeacher: TeacherProfile = {
      id: MOCK_TEACHERS.length + 1,
      user_id: 200 + MOCK_TEACHERS.length,
      department_id: data.department_id,
      employee_id: data.employee_id,
      designation: data.designation,
      user: {
        id: 200 + MOCK_TEACHERS.length,
        name: data.name,
        email: data.email,
        role_id: 2,
        role: { id: 2, name: 'teacher' },
      },
    };
    MOCK_TEACHERS.push(newTeacher);
    return newTeacher;
  },

  async update(id: number, data: Partial<CreateTeacherPayload>): Promise<TeacherProfile> {
    await delay(200);
    const idx = MOCK_TEACHERS.findIndex(t => t.id === id);
    if (idx !== -1) Object.assign(MOCK_TEACHERS[idx], data);
    return MOCK_TEACHERS[idx] ?? MOCK_TEACHERS[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Teacher deleted successfully.' };
  },
};
