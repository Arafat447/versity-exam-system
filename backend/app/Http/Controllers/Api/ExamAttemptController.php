<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Exam;
use App\Models\ExamAttempt;
use App\Services\EvaluationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExamAttemptController extends Controller
{
    protected EvaluationService $evaluationService;

    public function __construct(EvaluationService $evaluationService)
    {
        $this->evaluationService = $evaluationService;
    }

    public function startAttempt(Request $request, Exam $exam): JsonResponse
    {
        $user = $request->user();
        $student = $user->student;

        if (!$student) {
            return response()->json(['message' => 'Student profile not found.'], 403);
        }

        if ($exam->status === 'draft') {
            return response()->json(['message' => 'This exam is not published yet.'], 400);
        }

        // Check if an attempt already exists
        $attempt = ExamAttempt::where('exam_id', $exam->id)
            ->where('student_id', $student->id)
            ->first();

        if ($attempt) {
            if ($attempt->status !== 'in_progress') {
                return response()->json([
                    'message' => 'You have already submitted this exam.',
                    'attempt' => $attempt->load(['exam.course', 'result']),
                ], 400);
            }
        } else {
            $attempt = ExamAttempt::create([
                'exam_id' => $exam->id,
                'student_id' => $student->id,
                'started_at' => Carbon::now(),
                'status' => 'in_progress',
                'total_marks_obtained' => 0.0,
            ]);
        }

        $attempt->load([
            'exam.course.department',
            'exam.questions' => function ($q) {
                $q->orderBy('order', 'asc');
            },
            'exam.questions.options' => function ($q) {
                $q->select('id', 'question_id', 'option_text'); // omit is_correct for students
            },
            'answers',
        ]);

        return response()->json($attempt);
    }

    public function show(Request $request, ExamAttempt $attempt): JsonResponse
    {
        $user = $request->user();

        // Check ownership if student
        if ($user->isStudent() && $attempt->student_id !== $user->student?->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $attempt->load([
            'student.user',
            'student.department',
            'exam.course',
            'exam.questions.options' => function ($q) use ($user) {
                if ($user->isStudent()) {
                    $q->select('id', 'question_id', 'option_text');
                }
            },
            'answers.question.options',
            'result',
        ]);

        return response()->json($attempt);
    }

    public function submit(Request $request, ExamAttempt $attempt): JsonResponse
    {
        $user = $request->user();

        if ($user->isStudent() && $attempt->student_id !== $user->student?->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if ($attempt->status !== 'in_progress') {
            return response()->json(['message' => 'Exam is already submitted.'], 400);
        }

        $attempt->update([
            'submitted_at' => Carbon::now(),
        ]);

        // Trigger automatic evaluation for MCQ/True-False
        $this->evaluationService->autoEvaluateAttempt($attempt);

        $attempt->refresh();
        $attempt->load(['result', 'exam', 'answers']);

        return response()->json([
            'message' => 'Exam submitted successfully.',
            'attempt' => $attempt,
        ]);
    }
}
