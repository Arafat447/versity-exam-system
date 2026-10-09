import api from './api';
import type { User } from '../types/exam.types';

export interface LoginResponse {
  user: User;
  token: string;
  role: string;
  message?: string;
}

export const authService = {
  async login(credentials: { email: string; password: string }): Promise<LoginResponse> {
    const response = await api.post('/login', credentials);
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/logout');
    } finally {
      localStorage.removeItem('suems_token');
      localStorage.removeItem('suems_user');
    }
  },

  async getMe(): Promise<{ user: User }> {
    const response = await api.get('/me');
    return response.data;
  },

  async updateProfile(data: Partial<User>): Promise<{ user: User }> {
    const response = await api.put('/profile', data);
    return response.data;
  },

  async changePassword(data: { current_password: string; password: string; password_confirmation: string }): Promise<{ message: string }> {
    const response = await api.post('/change-password', data);
    return response.data;
  },
};
