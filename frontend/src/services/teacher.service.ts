import api from './api';
import type { TeacherProfile } from '../types/exam.types';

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
    const response = await api.get('/teachers', { params });
    return response.data;
  },

  async getById(id: number): Promise<TeacherProfile> {
    const response = await api.get(`/teachers/${id}`);
    return response.data;
  },

  async create(data: CreateTeacherPayload): Promise<TeacherProfile> {
    const response = await api.post('/teachers', data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateTeacherPayload>): Promise<TeacherProfile> {
    const response = await api.put(`/teachers/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/teachers/${id}`);
    return response.data;
  },
};
