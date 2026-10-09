import api from './api';
import type { DashboardStats } from '../types/exam.types';

export const dashboardService = {
  async getAdminStats(): Promise<DashboardStats['admin']> {
    const response = await api.get('/admin/dashboard-stats');
    return response.data;
  },

  async getTeacherStats(): Promise<DashboardStats['teacher']> {
    const response = await api.get('/teacher/dashboard-stats');
    return response.data;
  },

  async getStudentStats(): Promise<DashboardStats['student']> {
    const response = await api.get('/student/dashboard-stats');
    return response.data;
  },
};
