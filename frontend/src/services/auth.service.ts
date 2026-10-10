/**
 * AUTH SERVICE — Mock version for ui-demo branch
 * No real API calls; uses hardcoded demo users.
 */
import type { User } from '../types/exam.types';
import { DEMO_USERS, MOCK_ADMIN_USER, delay } from './mock-data';

export interface LoginResponse {
  user: User;
  token: string;
  role: string;
  message?: string;
}

export const authService = {
  async login(credentials: { email: string; password: string }): Promise<LoginResponse> {
    await delay(300);
    const entry = DEMO_USERS[credentials.email.toLowerCase()];
    if (entry && credentials.password === 'demo') {
      return {
        user: entry.user,
        token: entry.token,
        role: entry.user.role!.name,
        message: 'Login successful',
      };
    }
    throw new Error('Invalid credentials. Use any demo account with password: demo');
  },

  async logout(): Promise<void> {
    await delay(100);
    localStorage.removeItem('suems_token');
    localStorage.removeItem('suems_user');
  },

  async getMe(): Promise<{ user: User }> {
    await delay(80);
    const saved = localStorage.getItem('suems_user');
    if (saved) return { user: JSON.parse(saved) };
    return { user: MOCK_ADMIN_USER };
  },

  async updateProfile(data: Partial<User>): Promise<{ user: User }> {
    await delay(200);
    const saved = localStorage.getItem('suems_user');
    const user = saved ? { ...JSON.parse(saved), ...data } : data;
    localStorage.setItem('suems_user', JSON.stringify(user));
    return { user: user as User };
  },

  async changePassword(_data: { current_password: string; password: string; password_confirmation: string }): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Password changed successfully (demo mode).' };
  },
};
