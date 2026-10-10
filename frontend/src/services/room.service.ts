/**
 * ROOM SERVICE — Mock version for ui-demo branch
 * Types are imported from mock-data to avoid circular dependencies.
 */
import { MOCK_ROOMS, delay } from './mock-data';

export type { ExamRoom } from './mock-data';

export interface CreateRoomPayload {
  room_number: string;
  building?: string;
  capacity: number;
  description?: string;
}

import type { ExamRoom } from './mock-data';

export const roomService = {
  async getAll(): Promise<ExamRoom[]> {
    await delay();
    return [...MOCK_ROOMS];
  },

  async create(data: CreateRoomPayload): Promise<ExamRoom> {
    await delay(200);
    const newRoom: ExamRoom = {
      id: MOCK_ROOMS.length + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      building: data.building ?? null,
      description: data.description ?? null,
      room_number: data.room_number,
      capacity: data.capacity,
    };
    MOCK_ROOMS.push(newRoom);
    return newRoom;
  },

  async update(id: number, data: Partial<CreateRoomPayload>): Promise<ExamRoom> {
    await delay(200);
    const idx = MOCK_ROOMS.findIndex(r => r.id === id);
    if (idx !== -1) Object.assign(MOCK_ROOMS[idx], data);
    return MOCK_ROOMS[idx] ?? MOCK_ROOMS[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Room deleted successfully.' };
  },
};
