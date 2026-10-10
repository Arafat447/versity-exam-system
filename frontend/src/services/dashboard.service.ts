/**
 * DASHBOARD SERVICE — Mock version for ui-demo branch
 */
import type { DashboardStats } from '../types/exam.types';
import { MOCK_ADMIN_STATS, MOCK_TEACHER_STATS, MOCK_STUDENT_STATS, delay } from './mock-data';

export const dashboardService = {
  async getAdminStats(): Promise<DashboardStats['admin']> {
    await delay();
    return MOCK_ADMIN_STATS;
  },

  async getTeacherStats(): Promise<DashboardStats['teacher']> {
    await delay();
    return MOCK_TEACHER_STATS;
  },

  async getStudentStats(): Promise<DashboardStats['student']> {
    await delay();
    return MOCK_STUDENT_STATS;
  },
};
