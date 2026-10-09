import api from './api';

export interface ExamRoom {
  id: number;
  room_number: string;
  building: string | null;
  capacity: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateRoomPayload {
  room_number: string;
  building?: string;
  capacity: number;
  description?: string;
}

export const roomService = {
  async getAll(): Promise<ExamRoom[]> {
    const response = await api.get('/rooms');
    return response.data;
  },

  async create(data: CreateRoomPayload): Promise<ExamRoom> {
    const response = await api.post('/rooms', data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateRoomPayload>): Promise<ExamRoom> {
    const response = await api.put(`/rooms/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/rooms/${id}`);
    return response.data;
  },
};
