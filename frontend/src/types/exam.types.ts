export type UserRole = 'admin' | 'teacher' | 'student';

export interface User {
  id: number;
  name: string;
  email: string;
  role_id: number;
  role?: {
    id: number;
    name: UserRole;
  };
  student?: StudentProfile;
  teacher?: TeacherProfile;
  created_at?: string;
  updated_at?: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  students_count?: number;
  teachers_count?: number;
  courses_count?: number;
  created_at?: string;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  department_id: number;
  student_id: string; // e.g. CSE-2024-001
  batch: string;
  semester: string;
  user?: User;
  department?: Department;
  created_at?: string;
}

export interface TeacherProfile {
  id: number;
  user_id: number;
  department_id: number;
  employee_id: string;
  designation: string;
  user?: User;
  department?: Department;
  courses?: Course[];
  created_at?: string;
}

export interface Course {
  id: number;
  department_id: number;
  teacher_id?: number;
  code: string;
  name: string;
  credit_hours: number;
  semester: string;
  department?: Department;
  teacher?: TeacherProfile;
  exams_count?: number;
  created_at?: string;
}

export type ExamStatus = 'draft' | 'published' | 'ongoing' | 'ended';
export type ExamType = 'midterm' | 'final' | 'quiz' | 'class_test';

export interface Exam {
  id: number;
  course_id: number;
  created_by: number;
  title: string;
  type: ExamType;
  total_marks: number;
  pass_marks: number;
  duration_minutes: number;
  scheduled_at: string;
  status: ExamStatus;
  course?: Course;
  creator?: User;
  questions_count?: number;
  attempts_count?: number;
  questions?: Question[];
  attempts?: ExamAttempt[];
  student_attempt?: ExamAttempt;
  created_at?: string;
}

export type QuestionType = 'mcq' | 'true_false' | 'written';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface QuestionOption {
  id?: number;
  question_id?: number;
  option_text: string;
  is_correct: boolean;
}

export interface Question {
  id: number;
  exam_id: number;
  question_text: string;
  type: QuestionType;
  marks: number;
  difficulty: QuestionDifficulty;
  order: number;
  options?: QuestionOption[];
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'evaluated';

export interface ExamAttempt {
  id: number;
  exam_id: number;
  student_id: number;
  started_at: string;
  submitted_at?: string;
  status: AttemptStatus;
  total_marks_obtained?: number;
  exam?: Exam;
  student?: StudentProfile;
  answers?: Answer[];
  result?: Result;
}

export interface Answer {
  id?: number;
  attempt_id: number;
  question_id: number;
  selected_option_id?: number | null;
  written_answer?: string | null;
  marks_obtained?: number | null;
  is_correct?: boolean | null;
  teacher_feedback?: string | null;
  question?: Question;
}

export interface Result {
  id: number;
  attempt_id: number;
  student_id: number;
  exam_id: number;
  total_marks: number;
  obtained_marks: number;
  percentage: number;
  grade: string;
  grade_point: number;
  status: 'pass' | 'fail';
  published_at?: string | null;
  exam?: Exam;
  student?: StudentProfile;
  attempt?: ExamAttempt;
}

export interface GradeScale {
  id: number;
  min_percentage: number;
  max_percentage: number;
  grade: string;
  grade_point: number;
  description: string;
}

export interface DashboardStats {
  admin?: {
    total_students: number;
    total_teachers: number;
    total_departments: number;
    total_courses: number;
    total_exams: number;
    recent_exams: Exam[];
    department_stats: { name: string; code?: string; students: number; courses: number }[];
  };
  teacher?: {
    total_exams: number;
    active_exams: number;
    total_students_participated: number;
    average_marks: number;
    highest_marks: number;
    pending_evaluations: number;
    recent_exams: Exam[];
  };
  student?: {
    upcoming_exams_count: number;
    completed_exams_count: number;
    average_gpa: number;
    passed_exams: number;
    upcoming_exams: Exam[];
    recent_results: Result[];
    subject_performance: { subject: string; marks_percentage: number }[];
  };
}
