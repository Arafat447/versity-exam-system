import api from './api';
import type { Department } from '../types/exam.types';

export const departmentService = {
  async getAll(): Promise<Department[]> {
    const response = await api.get('/departments');
    return response.data;
  },

  async getById(id: number): Promise<Department> {
    const response = await api.get(`/departments/${id}`);
    return response.data;
  },

  async create(data: { name: string; code: string; description?: string }): Promise<Department> {
    const response = await api.post('/departments', data);
    return response.data;
  },

  async update(id: number, data: { name?: string; code?: string; description?: string }): Promise<Department> {
    const response = await api.put(`/departments/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/departments/${id}`);
    return response.data;
  },
};
