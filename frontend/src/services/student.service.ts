/**
 * STUDENT SERVICE — Mock version for ui-demo branch
 */
import type { StudentProfile } from '../types/exam.types';
import { MOCK_STUDENTS, delay } from './mock-data';

export interface CreateStudentPayload {
  name: string;
  email: string;
  password?: string;
  department_id: number;
  student_id: string;
  batch: string;
  semester: string;
}

export const studentService = {
  async getAll(params?: { department_id?: number; search?: string }): Promise<StudentProfile[]> {
    await delay();
    let result = [...MOCK_STUDENTS];
    if (params?.department_id) {
      result = result.filter(s => s.department_id === params.department_id);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      result = result.filter(s =>
        s.user?.name.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q)
      );
    }
    return result;
  },

  async getById(id: number): Promise<StudentProfile> {
    await delay();
    return MOCK_STUDENTS.find(s => s.id === id) ?? MOCK_STUDENTS[0];
  },

  async create(data: CreateStudentPayload): Promise<StudentProfile> {
    await delay(200);
    const newStudent: StudentProfile = {
      id: MOCK_STUDENTS.length + 1,
      user_id: 100 + MOCK_STUDENTS.length,
      department_id: data.department_id,
      student_id: data.student_id,
      batch: data.batch,
      semester: data.semester,
      user: {
        id: 100 + MOCK_STUDENTS.length,
        name: data.name,
        email: data.email,
        role_id: 3,
        role: { id: 3, name: 'student' },
      },
    };
    MOCK_STUDENTS.push(newStudent);
    return newStudent;
  },

  async update(id: number, data: Partial<CreateStudentPayload>): Promise<StudentProfile> {
    await delay(200);
    const idx = MOCK_STUDENTS.findIndex(s => s.id === id);
    if (idx !== -1) Object.assign(MOCK_STUDENTS[idx], data);
    return MOCK_STUDENTS[idx] ?? MOCK_STUDENTS[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Student deleted successfully.' };
  },
};
