/**
 * DEPARTMENT SERVICE — Mock version for ui-demo branch
 */
import type { Department } from '../types/exam.types';
import { MOCK_DEPARTMENTS, delay } from './mock-data';

export interface CreateDepartmentPayload {
  name: string;
  code: string;
  description?: string;
}

export const departmentService = {
  async getAll(): Promise<Department[]> {
    await delay();
    return [...MOCK_DEPARTMENTS];
  },

  async getById(id: number): Promise<Department> {
    await delay();
    return MOCK_DEPARTMENTS.find(d => d.id === id) ?? MOCK_DEPARTMENTS[0];
  },

  async create(data: CreateDepartmentPayload): Promise<Department> {
    await delay(200);
    const newDept: Department = {
      id: MOCK_DEPARTMENTS.length + 1,
      ...data,
      students_count: 0,
      teachers_count: 0,
      courses_count: 0,
      created_at: new Date().toISOString(),
    };
    MOCK_DEPARTMENTS.push(newDept);
    return newDept;
  },

  async update(id: number, data: Partial<CreateDepartmentPayload>): Promise<Department> {
    await delay(200);
    const idx = MOCK_DEPARTMENTS.findIndex(d => d.id === id);
    if (idx !== -1) Object.assign(MOCK_DEPARTMENTS[idx], data);
    return MOCK_DEPARTMENTS[idx] ?? MOCK_DEPARTMENTS[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Department deleted successfully.' };
  },
};
