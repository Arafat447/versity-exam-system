import api from './api';
import type { StudentProfile } from '../types/exam.types';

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
    const response = await api.get('/students', { params });
    return response.data;
  },

  async getById(id: number): Promise<StudentProfile> {
    const response = await api.get(`/students/${id}`);
    return response.data;
  },

  async create(data: CreateStudentPayload): Promise<StudentProfile> {
    const response = await api.post('/students', data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateStudentPayload>): Promise<StudentProfile> {
    const response = await api.put(`/students/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  },
};
