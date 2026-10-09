import api from './api';
import type { Course } from '../types/exam.types';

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
    const response = await api.get('/courses', { params });
    return response.data;
  },

  async getById(id: number): Promise<Course> {
    const response = await api.get(`/courses/${id}`);
    return response.data;
  },

  async create(data: CreateCoursePayload): Promise<Course> {
    const response = await api.post('/courses', data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateCoursePayload>): Promise<Course> {
    const response = await api.put(`/courses/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/courses/${id}`);
    return response.data;
  },
};
