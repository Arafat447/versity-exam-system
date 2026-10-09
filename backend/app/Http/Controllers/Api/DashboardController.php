<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Department;
use App\Models\Exam;
use App\Models\ExamAttempt;
use App\Models\Result;
use App\Models\Student;
use App\Models\Teacher;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function adminStats(): JsonResponse
    {
        $totalStudents = Student::count();
        $totalTeachers = Teacher::count();
        $totalDepartments = Department::count();
        $totalCourses = Course::count();
        $totalExams = Exam::count();

        $recentExams = Exam::with(['course', 'creator'])
            ->orderBy('id', 'desc')
            ->limit(5)
            ->get();

        $departmentStats = Department::withCount(['students', 'courses'])
            ->get()
            ->map(function ($dept) {
                return [
                    'name' => $dept->name,
                    'code' => $dept->code,
                    'students' => $dept->students_count,
                    'courses' => $dept->courses_count,
                ];
            });

        return response()->json([
            'total_students' => $totalStudents,
            'total_teachers' => $totalTeachers,
            'total_departments' => $totalDepartments,
            'total_courses' => $totalCourses,
            'total_exams' => $totalExams,
            'recent_exams' => $recentExams,
            'department_stats' => $departmentStats,
        ]);
    }

    public function teacherStats(Request $request): JsonResponse
    {
        $user = $request->user();
        $teacher = $user->teacher;

        $examQuery = Exam::where('created_by', $user->id);
        $totalExams = (clone $examQuery)->count();
        $activeExams = (clone $examQuery)->whereIn('status', ['published', 'ongoing'])->count();

        $examIds = (clone $examQuery)->pluck('id');
        $attempts = ExamAttempt::whereIn('exam_id', $examIds)->where('status', '!=', 'in_progress');
        $totalStudentsParticipated = (clone $attempts)->distinct('student_id')->count('student_id');

        $results = Result::whereIn('exam_id', $examIds);
        $averageMarks = (clone $results)->avg('percentage') ?? 0.0;
        $highestMarks = (clone $results)->max('obtained_marks') ?? 0.0;

        $pendingEvaluations = ExamAttempt::whereIn('exam_id', $examIds)
            ->where('status', 'submitted')
            ->count();

        $recentExams = (clone $examQuery)->with('course')
            ->withCount(['questions', 'attempts'])
            ->orderBy('id', 'desc')
            ->limit(5)
            ->get();

        return response()->json([
            'total_exams' => $totalExams,
            'active_exams' => $activeExams,
            'total_students_participated' => $totalStudentsParticipated,
            'average_marks' => round($averageMarks, 2),
            'highest_marks' => round($highestMarks, 2),
            'pending_evaluations' => $pendingEvaluations,
            'recent_exams' => $recentExams,
        ]);
    }

    public function studentStats(Request $request): JsonResponse
    {
        $user = $request->user();
        $student = $user->student;

        if (!$student) {
            return response()->json(['message' => 'Student profile not found.'], 403);
        }

        $upcomingExams = Exam::with(['course.teacher.user'])
            ->whereHas('course', function ($q) use ($student) {
                $q->where('department_id', $student->department_id);
            })
            ->whereIn('status', ['published', 'ongoing'])
            ->whereDoesntHave('attempts', function ($q) use ($student) {
                $q->where('student_id', $student->id)->where('status', '!=', 'in_progress');
            })
            ->orderBy('scheduled_at', 'asc')
            ->get();

        $results = Result::with(['exam.course'])
            ->where('student_id', $student->id)
            ->whereNotNull('published_at')
            ->orderBy('published_at', 'desc')
            ->get();

        $completedCount = $results->count();
        $averageGpa = $results->avg('grade_point') ?? 0.0;
        $passedCount = $results->where('status', 'pass')->count();

        // Subject performance chart data
        $subjectPerformance = $results->map(function ($res) {
            return [
                'subject' => $res->exam?->course?->code ?? 'Exam #' . $res->exam_id,
                'marks_percentage' => (float) $res->percentage,
            ];
        });

        return response()->json([
            'upcoming_exams_count' => $upcomingExams->count(),
            'completed_exams_count' => $completedCount,
            'average_gpa' => round($averageGpa, 2),
            'passed_exams' => $passedCount,
            'upcoming_exams' => $upcomingExams->take(5),
            'recent_results' => $results->take(5),
            'subject_performance' => $subjectPerformance,
        ]);
    }
}
