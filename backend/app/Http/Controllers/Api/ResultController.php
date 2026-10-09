<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Exam;
use App\Models\Result;
use App\Services\ResultService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ResultController extends Controller
{
    protected ResultService $resultService;

    public function __construct(ResultService $resultService)
    {
        $this->resultService = $resultService;
    }

    public function studentResults(Request $request): JsonResponse
    {
        $user = $request->user();
        $student = $user->student;

        if (!$student) {
            return response()->json(['message' => 'Student profile not found.'], 403);
        }

        $results = Result::with(['exam.course', 'attempt'])
            ->where('student_id', $student->id)
            ->whereNotNull('published_at')
            ->orderBy('published_at', 'desc')
            ->get();

        return response()->json($results);
    }

    public function show(Request $request, Result $result): JsonResponse
    {
        $user = $request->user();

        // Check if student owns the result and it's published
        if ($user->isStudent()) {
            if ($result->student_id !== $user->student?->id) {
                return response()->json(['message' => 'Unauthorized.'], 403);
            }
            if (!$result->published_at) {
                return response()->json(['message' => 'Result is not published yet.'], 400);
            }
        }

        $result->load([
            'student.user',
            'student.department',
            'exam.course.department',
            'exam.creator',
            'attempt.answers.question.options',
            'attempt.answers.selectedOption',
        ]);

        return response()->json($result);
    }

    public function examResults(Request $request, Exam $exam): JsonResponse
    {
        $results = Result::with(['student.user', 'student.department', 'attempt'])
            ->where('exam_id', $exam->id)
            ->orderBy('obtained_marks', 'desc')
            ->get();

        return response()->json($results);
    }

    public function publish(Request $request, Exam $exam): JsonResponse
    {
        $count = $this->resultService->publishExamResults($exam);

        return response()->json([
            'message' => 'Exam results published successfully.',
            'published_count' => $count,
        ]);
    }

    public function unpublish(Request $request, Exam $exam): JsonResponse
    {
        $count = $this->resultService->unpublishExamResults($exam);

        return response()->json([
            'message' => 'Exam results unpublished successfully.',
            'unpublished_count' => $count,
        ]);
    }
}
