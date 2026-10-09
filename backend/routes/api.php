<?php

use App\Http\Controllers\Api\AnswerController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\EvaluationController;
use App\Http\Controllers\Api\ExamAttemptController;
use App\Http\Controllers\Api\ExamController;
use App\Http\Controllers\Api\ExamRoomController;
use App\Http\Controllers\Api\ExamRoutineController;
use App\Http\Controllers\Api\QuestionController;
use App\Http\Controllers\Api\ResultController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\TeacherController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::post('/login', [AuthController::class, 'login']);

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth & Profile
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    // Admin routes
    Route::middleware('role:admin')->group(function () {
        Route::get('/admin/dashboard-stats', [DashboardController::class, 'adminStats']);

        // Departments
        Route::apiResource('departments', DepartmentController::class);

        // Students
        Route::apiResource('students', StudentController::class);

        // Teachers
        Route::apiResource('teachers', TeacherController::class);

        // Courses (full admin CRUD)
        Route::apiResource('courses', CourseController::class);

        // Exam Rooms (Admin manages rooms master list)
        Route::apiResource('rooms', ExamRoomController::class)->parameters(['rooms' => 'examRoom']);
    });

    // Teacher & Admin routes
    Route::middleware('role:teacher,admin')->group(function () {
        Route::get('/teacher/dashboard-stats', [DashboardController::class, 'teacherStats']);

        // Courses read for teacher
        Route::get('/courses', [CourseController::class, 'index']);
        Route::get('/courses/{course}', [CourseController::class, 'show']);

        // Exams
        Route::apiResource('exams', ExamController::class);
        Route::post('/exams/{exam}/publish', [ExamController::class, 'publish']);
        Route::post('/exams/{exam}/unpublish', [ExamController::class, 'unpublish']);

        // Questions
        Route::get('/exams/{exam}/questions', [QuestionController::class, 'index']);
        Route::post('/exams/{exam}/questions', [QuestionController::class, 'store']);
        Route::put('/questions/{question}', [QuestionController::class, 'update']);
        Route::delete('/questions/{question}', [QuestionController::class, 'destroy']);

        // Evaluations & Results
        Route::post('/attempts/{attempt}/evaluate', [EvaluationController::class, 'evaluate']);
        Route::get('/exams/{exam}/results', [ResultController::class, 'examResults']);
        Route::post('/exams/{exam}/publish-results', [ResultController::class, 'publish']);
        Route::post('/exams/{exam}/unpublish-results', [ResultController::class, 'unpublish']);

        // Exam Routines (Teacher creates & manages)
        Route::get('/rooms', [ExamRoomController::class, 'index']); // teachers can view rooms
        Route::apiResource('routines', ExamRoutineController::class)->parameters(['routines' => 'examRoutine']);
        Route::post('/routines/{examRoutine}/publish', [ExamRoutineController::class, 'publish']);
        Route::post('/routines/{examRoutine}/unpublish', [ExamRoutineController::class, 'unpublish']);
        Route::post('/routines/{examRoutine}/auto-allocate', [ExamRoutineController::class, 'autoAllocate']);
        Route::get('/routines/{examRoutine}/seat-chart', [ExamRoutineController::class, 'seatChart']);
    });

    // Student routes
    Route::middleware('role:student')->group(function () {
        Route::get('/student/dashboard-stats', [DashboardController::class, 'studentStats']);
        Route::get('/student/available-exams', [ExamController::class, 'studentAvailable']);
        Route::post('/exams/{exam}/attempt', [ExamAttemptController::class, 'startAttempt']);
        Route::post('/attempts/{attempt}/answer', [AnswerController::class, 'saveAnswer']);
        Route::post('/attempts/{attempt}/submit', [ExamAttemptController::class, 'submit']);
        Route::get('/student/results', [ResultController::class, 'studentResults']);
        Route::get('/student/my-routines', [ExamRoutineController::class, 'myRoutines']);
    });

    // Shared routes (all authenticated roles can view attempt and result detail subject to ownership)
    Route::get('/attempts/{attempt}', [ExamAttemptController::class, 'show']);
    Route::get('/results/{result}', [ResultController::class, 'show']);
});
