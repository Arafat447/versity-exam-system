/**
 * ROUTINE SERVICE — Mock version for ui-demo branch
 * Types are imported from mock-data to avoid circular dependencies.
 */
import { MOCK_ROUTINES, MOCK_MY_ROUTINES, delay } from './mock-data';

// Re-export types from mock-data for consumers
export type {
  ExamRoutine,
  ExamRoomAllocationDetail,
  StudentSeatAllocationDetail,
  MySeatRoutine,
} from './mock-data';

import type {
  ExamRoutine,
  ExamRoomAllocationDetail,
  MySeatRoutine,
} from './mock-data';

export interface RoomAllocation {
  room_id: number;
  capacity_used: number;
}

export interface CreateRoutinePayload {
  exam_id: number;
  title: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  venue_building?: string;
  instructions?: string;
  rooms: RoomAllocation[];
}

export const routineService = {
  async getAll(params?: { exam_id?: number }): Promise<ExamRoutine[]> {
    await delay();
    if (params?.exam_id) return MOCK_ROUTINES.filter(r => r.exam_id === params.exam_id);
    return [...MOCK_ROUTINES];
  },

  async getById(id: number): Promise<ExamRoutine> {
    await delay();
    return MOCK_ROUTINES.find(r => r.id === id) ?? MOCK_ROUTINES[0];
  },

  async create(data: CreateRoutinePayload): Promise<ExamRoutine> {
    await delay(200);
    const newRoutine: ExamRoutine = {
      id: MOCK_ROUTINES.length + 1,
      created_by: 2,
      status: 'draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      seat_allocations_count: 0,
      room_allocations: [],
      exam_id: data.exam_id,
      title: data.title,
      exam_date: data.exam_date,
      start_time: data.start_time,
      end_time: data.end_time,
      venue_building: data.venue_building ?? null,
      instructions: data.instructions ?? null,
    };
    MOCK_ROUTINES.push(newRoutine);
    return newRoutine;
  },

  async update(id: number, data: Partial<CreateRoutinePayload>): Promise<ExamRoutine> {
    await delay(200);
    const idx = MOCK_ROUTINES.findIndex(r => r.id === id);
    if (idx !== -1) Object.assign(MOCK_ROUTINES[idx], data);
    return MOCK_ROUTINES[idx] ?? MOCK_ROUTINES[0];
  },

  async delete(_id: number): Promise<{ message: string }> {
    await delay(200);
    return { message: 'Routine deleted successfully.' };
  },

  async publish(id: number): Promise<{ message: string; routine: ExamRoutine }> {
    await delay(200);
    const idx = MOCK_ROUTINES.findIndex(r => r.id === id);
    if (idx !== -1) MOCK_ROUTINES[idx].status = 'published';
    return { message: 'Routine published.', routine: MOCK_ROUTINES[idx] ?? MOCK_ROUTINES[0] };
  },

  async unpublish(id: number): Promise<{ message: string; routine: ExamRoutine }> {
    await delay(200);
    const idx = MOCK_ROUTINES.findIndex(r => r.id === id);
    if (idx !== -1) MOCK_ROUTINES[idx].status = 'draft';
    return { message: 'Routine unpublished.', routine: MOCK_ROUTINES[idx] ?? MOCK_ROUTINES[0] };
  },

  async autoAllocate(_id: number): Promise<{ allocated: number; total_students: number; message: string }> {
    await delay(500);
    return { allocated: 32, total_students: 32, message: 'Seats auto-allocated successfully.' };
  },

  async getSeatChart(id: number): Promise<ExamRoutine> {
    await delay();
    return MOCK_ROUTINES.find(r => r.id === id) ?? MOCK_ROUTINES[0];
  },

  async getMyRoutines(): Promise<MySeatRoutine[]> {
    await delay();
    return [...MOCK_MY_ROUTINES];
  },
};
