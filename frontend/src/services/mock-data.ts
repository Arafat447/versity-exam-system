/**
 * 🎭 MOCK DATA — ui-demo branch
 * All API calls are replaced with this realistic dummy data so the UI
 * can be demonstrated to teachers without a running backend.
 */

import type {
  User, Department, StudentProfile, TeacherProfile,
  Course, Exam, Question, ExamAttempt, Result, DashboardStats,
} from '../types/exam.types';

// Inline types to avoid circular imports with service files
export interface ExamRoom {
  id: number;
  room_number: string;
  building: string | null;
  capacity: number;
  description: string | null;
  created_at: string;
  updated_at: string;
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
    user: { id: number; name: string; email: string };
  };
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
      department?: { id: number; name: string };
    };
  };
  creator?: { id: number; name: string };
  room_allocations?: ExamRoomAllocationDetail[];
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

// ─── USERS ──────────────────────────────────────────────────────────────────

export const MOCK_ADMIN_USER: User = {
  id: 1,
  name: 'Dr. Admin User',
  email: 'admin@demo.com',
  role_id: 1,
  role: { id: 1, name: 'admin' },
  created_at: '2024-01-01T00:00:00Z',
};

export const MOCK_TEACHER_USER: User = {
  id: 2,
  name: 'Prof. Sarah Khan',
  email: 'teacher@demo.com',
  role_id: 2,
  role: { id: 2, name: 'teacher' },
  teacher: {
    id: 1,
    user_id: 2,
    department_id: 1,
    employee_id: 'EMP-001',
    designation: 'Associate Professor',
  },
  created_at: '2024-01-02T00:00:00Z',
};

export const MOCK_STUDENT_USER: User = {
  id: 3,
  name: 'Arafat Hossain',
  email: 'student@demo.com',
  role_id: 3,
  role: { id: 3, name: 'student' },
  student: {
    id: 1,
    user_id: 3,
    department_id: 1,
    student_id: 'CSE-2024-001',
    batch: '2024',
    semester: '6th',
  },
  created_at: '2024-01-03T00:00:00Z',
};

export const DEMO_USERS: Record<string, { user: User; token: string }> = {
  'admin@demo.com': { user: MOCK_ADMIN_USER, token: 'mock-admin-token-xyz' },
  'teacher@demo.com': { user: MOCK_TEACHER_USER, token: 'mock-teacher-token-xyz' },
  'student@demo.com': { user: MOCK_STUDENT_USER, token: 'mock-student-token-xyz' },
};

// ─── DEPARTMENTS ─────────────────────────────────────────────────────────────

export const MOCK_DEPARTMENTS: Department[] = [
  { id: 1, name: 'Computer Science & Engineering', code: 'CSE', description: 'Core CS and software engineering courses', students_count: 120, teachers_count: 18, courses_count: 24, created_at: '2024-01-01T00:00:00Z' },
  { id: 2, name: 'Electrical & Electronic Engineering', code: 'EEE', description: 'Circuits, signal processing, and electronics', students_count: 95, teachers_count: 14, courses_count: 20, created_at: '2024-01-01T00:00:00Z' },
  { id: 3, name: 'Business Administration', code: 'BBA', description: 'Management, marketing, and finance', students_count: 140, teachers_count: 16, courses_count: 22, created_at: '2024-01-01T00:00:00Z' },
  { id: 4, name: 'Civil Engineering', code: 'CE', description: 'Structures, construction, and infrastructure', students_count: 80, teachers_count: 12, courses_count: 18, created_at: '2024-01-01T00:00:00Z' },
  { id: 5, name: 'Mathematics', code: 'MATH', description: 'Pure and applied mathematics', students_count: 60, teachers_count: 10, courses_count: 15, created_at: '2024-01-01T00:00:00Z' },
];

// ─── TEACHERS ────────────────────────────────────────────────────────────────

export const MOCK_TEACHERS: TeacherProfile[] = [
  { id: 1, user_id: 2, department_id: 1, employee_id: 'EMP-001', designation: 'Associate Professor', department: MOCK_DEPARTMENTS[0], user: MOCK_TEACHER_USER },
  { id: 2, user_id: 10, department_id: 1, employee_id: 'EMP-002', designation: 'Lecturer', department: MOCK_DEPARTMENTS[0], user: { id: 10, name: 'Mr. Karim Ahmed', email: 'karim@demo.com', role_id: 2, role: { id: 2, name: 'teacher' } } },
  { id: 3, user_id: 11, department_id: 2, employee_id: 'EMP-003', designation: 'Professor', department: MOCK_DEPARTMENTS[1], user: { id: 11, name: 'Dr. Ritu Sharma', email: 'ritu@demo.com', role_id: 2, role: { id: 2, name: 'teacher' } } },
  { id: 4, user_id: 12, department_id: 3, employee_id: 'EMP-004', designation: 'Senior Lecturer', department: MOCK_DEPARTMENTS[2], user: { id: 12, name: 'Ms. Nadia Islam', email: 'nadia@demo.com', role_id: 2, role: { id: 2, name: 'teacher' } } },
  { id: 5, user_id: 13, department_id: 4, employee_id: 'EMP-005', designation: 'Assistant Professor', department: MOCK_DEPARTMENTS[3], user: { id: 13, name: 'Dr. Tanvir Hasan', email: 'tanvir@demo.com', role_id: 2, role: { id: 2, name: 'teacher' } } },
];

// ─── STUDENTS ────────────────────────────────────────────────────────────────

export const MOCK_STUDENTS: StudentProfile[] = [
  { id: 1, user_id: 3, department_id: 1, student_id: 'CSE-2024-001', batch: '2024', semester: '6th', department: MOCK_DEPARTMENTS[0], user: MOCK_STUDENT_USER },
  { id: 2, user_id: 20, department_id: 1, student_id: 'CSE-2024-002', batch: '2024', semester: '6th', department: MOCK_DEPARTMENTS[0], user: { id: 20, name: 'Rina Begum', email: 'rina@demo.com', role_id: 3, role: { id: 3, name: 'student' } } },
  { id: 3, user_id: 21, department_id: 1, student_id: 'CSE-2023-010', batch: '2023', semester: '8th', department: MOCK_DEPARTMENTS[0], user: { id: 21, name: 'Sabbir Hossain', email: 'sabbir@demo.com', role_id: 3, role: { id: 3, name: 'student' } } },
  { id: 4, user_id: 22, department_id: 2, student_id: 'EEE-2024-001', batch: '2024', semester: '4th', department: MOCK_DEPARTMENTS[1], user: { id: 22, name: 'Mitu Akhter', email: 'mitu@demo.com', role_id: 3, role: { id: 3, name: 'student' } } },
  { id: 5, user_id: 23, department_id: 3, student_id: 'BBA-2024-003', batch: '2024', semester: '2nd', department: MOCK_DEPARTMENTS[2], user: { id: 23, name: 'Farhan Islam', email: 'farhan@demo.com', role_id: 3, role: { id: 3, name: 'student' } } },
  { id: 6, user_id: 24, department_id: 1, student_id: 'CSE-2024-003', batch: '2024', semester: '6th', department: MOCK_DEPARTMENTS[0], user: { id: 24, name: 'Rakib Hasan', email: 'rakib@demo.com', role_id: 3, role: { id: 3, name: 'student' } } },
  { id: 7, user_id: 25, department_id: 2, student_id: 'EEE-2023-005', batch: '2023', semester: '6th', department: MOCK_DEPARTMENTS[1], user: { id: 25, name: 'Sadia Rahman', email: 'sadia@demo.com', role_id: 3, role: { id: 3, name: 'student' } } },
];

// ─── COURSES ─────────────────────────────────────────────────────────────────

export const MOCK_COURSES: Course[] = [
  { id: 1, department_id: 1, teacher_id: 1, code: 'CSE301', name: 'Data Structures & Algorithms', credit_hours: 3, semester: '6th', department: MOCK_DEPARTMENTS[0], teacher: MOCK_TEACHERS[0], exams_count: 3 },
  { id: 2, department_id: 1, teacher_id: 1, code: 'CSE302', name: 'Database Management Systems', credit_hours: 3, semester: '6th', department: MOCK_DEPARTMENTS[0], teacher: MOCK_TEACHERS[0], exams_count: 2 },
  { id: 3, department_id: 1, teacher_id: 2, code: 'CSE201', name: 'Object Oriented Programming', credit_hours: 3, semester: '4th', department: MOCK_DEPARTMENTS[0], teacher: MOCK_TEACHERS[1], exams_count: 4 },
  { id: 4, department_id: 2, teacher_id: 3, code: 'EEE301', name: 'Signal Processing', credit_hours: 3, semester: '6th', department: MOCK_DEPARTMENTS[1], teacher: MOCK_TEACHERS[2], exams_count: 2 },
  { id: 5, department_id: 3, teacher_id: 4, code: 'BBA201', name: 'Principles of Marketing', credit_hours: 3, semester: '4th', department: MOCK_DEPARTMENTS[2], teacher: MOCK_TEACHERS[3], exams_count: 2 },
  { id: 6, department_id: 1, teacher_id: 1, code: 'CSE401', name: 'Artificial Intelligence', credit_hours: 3, semester: '8th', department: MOCK_DEPARTMENTS[0], teacher: MOCK_TEACHERS[0], exams_count: 1 },
];

// ─── EXAMS ───────────────────────────────────────────────────────────────────

export const MOCK_EXAMS: Exam[] = [
  {
    id: 1, course_id: 1, created_by: 2,
    title: 'DSA Midterm Examination', type: 'midterm',
    total_marks: 50, pass_marks: 20, duration_minutes: 90,
    scheduled_at: '2026-10-20T09:00:00Z', status: 'published',
    course: MOCK_COURSES[0], creator: MOCK_TEACHER_USER,
    questions_count: 10, attempts_count: 5,
  },
  {
    id: 2, course_id: 2, created_by: 2,
    title: 'DBMS Final Examination', type: 'final',
    total_marks: 100, pass_marks: 40, duration_minutes: 180,
    scheduled_at: '2026-11-05T10:00:00Z', status: 'draft',
    course: MOCK_COURSES[1], creator: MOCK_TEACHER_USER,
    questions_count: 20, attempts_count: 0,
  },
  {
    id: 3, course_id: 1, created_by: 2,
    title: 'DSA Quiz #1', type: 'quiz',
    total_marks: 20, pass_marks: 8, duration_minutes: 30,
    scheduled_at: '2026-09-15T09:00:00Z', status: 'ended',
    course: MOCK_COURSES[0], creator: MOCK_TEACHER_USER,
    questions_count: 5, attempts_count: 25,
  },
  {
    id: 4, course_id: 6, created_by: 2,
    title: 'AI Class Test', type: 'class_test',
    total_marks: 15, pass_marks: 6, duration_minutes: 45,
    scheduled_at: '2026-10-25T11:00:00Z', status: 'published',
    course: MOCK_COURSES[5], creator: MOCK_TEACHER_USER,
    questions_count: 8, attempts_count: 2,
  },
  {
    id: 5, course_id: 2, created_by: 2,
    title: 'DBMS Midterm', type: 'midterm',
    total_marks: 50, pass_marks: 20, duration_minutes: 90,
    scheduled_at: '2026-09-01T09:00:00Z', status: 'ended',
    course: MOCK_COURSES[1], creator: MOCK_TEACHER_USER,
    questions_count: 10, attempts_count: 28,
  },
];

// ─── QUESTIONS ───────────────────────────────────────────────────────────────

export const MOCK_QUESTIONS: Question[] = [
  {
    id: 1, exam_id: 1,
    question_text: 'What is the time complexity of binary search?',
    type: 'mcq', marks: 5, difficulty: 'easy', order: 1,
    options: [
      { id: 1, question_id: 1, option_text: 'O(n)', is_correct: false },
      { id: 2, question_id: 1, option_text: 'O(log n)', is_correct: true },
      { id: 3, question_id: 1, option_text: 'O(n^2)', is_correct: false },
      { id: 4, question_id: 1, option_text: 'O(1)', is_correct: false },
    ],
  },
  {
    id: 2, exam_id: 1,
    question_text: 'A stack follows LIFO (Last In First Out) principle.',
    type: 'true_false', marks: 3, difficulty: 'easy', order: 2,
    options: [
      { id: 5, question_id: 2, option_text: 'True', is_correct: true },
      { id: 6, question_id: 2, option_text: 'False', is_correct: false },
    ],
  },
  {
    id: 3, exam_id: 1,
    question_text: 'Explain the difference between BFS and DFS traversal algorithms with examples.',
    type: 'written', marks: 10, difficulty: 'hard', order: 3,
  },
  {
    id: 4, exam_id: 1,
    question_text: 'Which data structure is used in implementing recursion?',
    type: 'mcq', marks: 5, difficulty: 'medium', order: 4,
    options: [
      { id: 7, question_id: 4, option_text: 'Queue', is_correct: false },
      { id: 8, question_id: 4, option_text: 'Stack', is_correct: true },
      { id: 9, question_id: 4, option_text: 'Linked List', is_correct: false },
      { id: 10, question_id: 4, option_text: 'Array', is_correct: false },
    ],
  },
];

// ─── EXAM ATTEMPTS ───────────────────────────────────────────────────────────

export const MOCK_ATTEMPTS: ExamAttempt[] = [
  {
    id: 1, exam_id: 1, student_id: 1,
    started_at: '2026-09-15T09:00:00Z',
    submitted_at: '2026-09-15T09:27:00Z',
    status: 'evaluated', total_marks_obtained: 36,
    exam: MOCK_EXAMS[0], student: MOCK_STUDENTS[0],
  },
  {
    id: 2, exam_id: 3, student_id: 1,
    started_at: '2026-09-15T09:00:00Z',
    submitted_at: '2026-09-15T09:28:00Z',
    status: 'evaluated', total_marks_obtained: 17,
    exam: MOCK_EXAMS[2], student: MOCK_STUDENTS[0],
  },
];

// ─── RESULTS ─────────────────────────────────────────────────────────────────

export const MOCK_RESULTS: Result[] = [
  {
    id: 1, attempt_id: 1, student_id: 1, exam_id: 1,
    total_marks: 50, obtained_marks: 36,
    percentage: 72, grade: 'B+', grade_point: 3.25, status: 'pass',
    published_at: '2026-09-20T00:00:00Z',
    exam: MOCK_EXAMS[0], student: MOCK_STUDENTS[0],
  },
  {
    id: 2, attempt_id: 2, student_id: 1, exam_id: 3,
    total_marks: 20, obtained_marks: 17,
    percentage: 85, grade: 'A', grade_point: 4.0, status: 'pass',
    published_at: '2026-09-18T00:00:00Z',
    exam: MOCK_EXAMS[2], student: MOCK_STUDENTS[0],
  },
];

// ─── ROOMS ───────────────────────────────────────────────────────────────────

// Suppress unused type warning
export type { DashboardStats };

export const MOCK_ROOMS: ExamRoom[] = [
  { id: 1, room_number: 'Room 101', building: 'Academic Block A', capacity: 40, description: 'Ground floor main hall', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z' },
  { id: 2, room_number: 'Room 202', building: 'Academic Block A', capacity: 35, description: 'Second floor lecture hall', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z' },
  { id: 3, room_number: 'Lab 301', building: 'Science Block', capacity: 30, description: 'Computer lab', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z' },
  { id: 4, room_number: 'Auditorium', building: 'Main Building', capacity: 120, description: 'Large auditorium for final exams', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z' },
  { id: 5, room_number: 'Room 105', building: 'Academic Block B', capacity: 45, description: 'Newly renovated classroom', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z' },
];

// ─── ROUTINES ────────────────────────────────────────────────────────────────

export const MOCK_ROUTINES: ExamRoutine[] = [
  {
    id: 1, exam_id: 1, created_by: 2,
    title: 'DSA Midterm Routine - October 2026',
    exam_date: '2026-10-20', start_time: '09:00', end_time: '10:30',
    venue_building: 'Academic Block A',
    instructions: 'Students must bring their student ID and arrive 10 minutes early. Mobile phones are not allowed.',
    status: 'published',
    created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-02T00:00:00Z',
    seat_allocations_count: 32,
    exam: {
      id: 1, title: 'DSA Midterm Examination', type: 'midterm',
      course: { id: 1, name: 'Data Structures & Algorithms', code: 'CSE301', department: { id: 1, name: 'CSE' } },
    },
    creator: { id: 2, name: 'Prof. Sarah Khan' },
    room_allocations: [
      {
        id: 1, routine_id: 1, room_id: 1, capacity_used: 32, sort_order: 1,
        room: { id: 1, room_number: 'Room 101', building: 'Academic Block A', capacity: 40, description: 'Ground floor main hall', created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-01T00:00:00Z' },
        seat_allocations: [
          { id: 1, routine_id: 1, room_allocation_id: 1, student_id: 1, seat_number: 'A-01', student: { id: 1, student_id: 'CSE-2024-001', batch: '2024', semester: '6th', user: { id: 3, name: 'Arafat Hossain', email: 'student@demo.com' } } },
          { id: 2, routine_id: 1, room_allocation_id: 1, student_id: 2, seat_number: 'A-02', student: { id: 2, student_id: 'CSE-2024-002', batch: '2024', semester: '6th', user: { id: 20, name: 'Rina Begum', email: 'rina@demo.com' } } },
        ],
      },
    ],
  },
  {
    id: 2, exam_id: 4, created_by: 2,
    title: 'AI Class Test - October 2026',
    exam_date: '2026-10-25', start_time: '11:00', end_time: '11:45',
    venue_building: 'Academic Block B',
    instructions: 'Open book allowed. Bring your course notes.',
    status: 'draft',
    created_at: '2026-10-05T00:00:00Z', updated_at: '2026-10-05T00:00:00Z',
    seat_allocations_count: 0,
    exam: {
      id: 4, title: 'AI Class Test', type: 'class_test',
      course: { id: 6, name: 'Artificial Intelligence', code: 'CSE401', department: { id: 1, name: 'CSE' } },
    },
    creator: { id: 2, name: 'Prof. Sarah Khan' },
    room_allocations: [],
  },
];

// ─── MY SEAT (student) ───────────────────────────────────────────────────────

export const MOCK_MY_ROUTINES: MySeatRoutine[] = [
  {
    id: 1, routine_id: 1, room_allocation_id: 1, student_id: 1,
    seat_number: 'A-01',
    routine: MOCK_ROUTINES[0],
    room_allocation: MOCK_ROUTINES[0].room_allocations![0],
  },
];

// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────

export const MOCK_ADMIN_STATS: DashboardStats['admin'] = {
  total_students: 495, total_teachers: 70, total_departments: 5,
  total_courses: 99, total_exams: 48,
  recent_exams: MOCK_EXAMS.slice(0, 4),
  department_stats: [
    { name: 'CSE', code: 'CSE', students: 120, courses: 24 },
    { name: 'EEE', code: 'EEE', students: 95, courses: 20 },
    { name: 'BBA', code: 'BBA', students: 140, courses: 22 },
    { name: 'CE', code: 'CE', students: 80, courses: 18 },
    { name: 'MATH', code: 'MATH', students: 60, courses: 15 },
  ],
};

export const MOCK_TEACHER_STATS: DashboardStats['teacher'] = {
  total_exams: 12, active_exams: 3,
  total_students_participated: 186,
  average_marks: 67.4, highest_marks: 98, pending_evaluations: 4,
  recent_exams: MOCK_EXAMS.slice(0, 4),
};

export const MOCK_STUDENT_STATS: DashboardStats['student'] = {
  upcoming_exams_count: 2, completed_exams_count: 5,
  average_gpa: 3.62, passed_exams: 5,
  upcoming_exams: MOCK_EXAMS.filter(e => e.status === 'published'),
  recent_results: MOCK_RESULTS,
  subject_performance: [
    { subject: 'DSA', marks_percentage: 72 },
    { subject: 'DBMS', marks_percentage: 85 },
    { subject: 'OOP', marks_percentage: 91 },
    { subject: 'AI', marks_percentage: 78 },
    { subject: 'Signals', marks_percentage: 65 },
  ],
};

/** Simulates an async API delay (50-150ms) for realism */
export const delay = (ms = 80) => new Promise(resolve => setTimeout(resolve, ms));
