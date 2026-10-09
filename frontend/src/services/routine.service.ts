import api from './api';
import type { ExamRoom } from './room.service';

export interface RoomAllocation {
  room_id: number;
  capacity_used: number;
}

export interface ExamRoomAllocationDetail {
  id: number;
  routine_id: number;
  room_id: number;
  capacity_used: number;
  sort_order: number;
  room: ExamRoom;
  seat_allocations?: StudentSeatAllocationDetail[];
}

export interface StudentSeatAllocationDetail {
  id: number;
  routine_id: number;
  room_allocation_id: number;
  student_id: number;
  seat_number: string | null;
  student: {
    id: number;
    student_id: string;
    batch: string;
    semester: string;
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
}

export interface ExamRoutine {
  id: number;
  exam_id: number;
  created_by: number;
  title: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  venue_building: string | null;
  instructions: string | null;
  status: 'draft' | 'published';
  created_at: string;
  updated_at: string;
  seat_allocations_count?: number;
  exam?: {
    id: number;
    title: string;
    type: string;
    course?: {
      id: number;
      name: string;
      code: string;
      department?: {
        id: number;
        name: string;
      };
    };
  };
  creator?: {
    id: number;
    name: string;
  };
  room_allocations?: ExamRoomAllocationDetail[];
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

export interface MySeatRoutine {
  id: number;
  routine_id: number;
  room_allocation_id: number;
  student_id: number;
  seat_number: string | null;
  routine: ExamRoutine;
  room_allocation: ExamRoomAllocationDetail;
}

export const routineService = {
  async getAll(params?: { exam_id?: number }): Promise<ExamRoutine[]> {
    const response = await api.get('/routines', { params });
    return response.data;
  },

  async getById(id: number): Promise<ExamRoutine> {
    const response = await api.get(`/routines/${id}`);
    return response.data;
  },

  async create(data: CreateRoutinePayload): Promise<ExamRoutine> {
    const response = await api.post('/routines', data);
    return response.data;
  },

  async update(id: number, data: Partial<CreateRoutinePayload>): Promise<ExamRoutine> {
    const response = await api.put(`/routines/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/routines/${id}`);
    return response.data;
  },

  async publish(id: number): Promise<{ message: string; routine: ExamRoutine }> {
    const response = await api.post(`/routines/${id}/publish`);
    return response.data;
  },

  async unpublish(id: number): Promise<{ message: string; routine: ExamRoutine }> {
    const response = await api.post(`/routines/${id}/unpublish`);
    return response.data;
  },

  async autoAllocate(id: number): Promise<{ allocated: number; total_students: number; message: string }> {
    const response = await api.post(`/routines/${id}/auto-allocate`);
    return response.data;
  },

  async getSeatChart(id: number): Promise<ExamRoutine> {
    const response = await api.get(`/routines/${id}/seat-chart`);
    return response.data;
  },

  async getMyRoutines(): Promise<MySeatRoutine[]> {
    const response = await api.get('/student/my-routines');
    return response.data;
  },
};
