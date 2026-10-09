<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Services\EvaluationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EvaluationController extends Controller
{
    protected EvaluationService $evaluationService;

    public function __construct(EvaluationService $evaluationService)
    {
        $this->evaluationService = $evaluationService;
    }

    public function evaluate(Request $request, ExamAttempt $attempt): JsonResponse
    {
        $validated = $request->validate([
            'evaluations' => 'required|array',
            'evaluations.*.question_id' => 'required|exists:questions,id',
            'evaluations.*.marks_obtained' => 'required|numeric|min:0',
            'evaluations.*.feedback' => 'nullable|string',
        ]);

        $this->evaluationService->gradeWrittenQuestions($attempt, $validated['evaluations']);

        $attempt->refresh();
        $attempt->load(['student.user', 'exam', 'answers.question', 'result']);

        return response()->json([
            'message' => 'Written questions evaluated successfully',
            'attempt' => $attempt,
        ]);
    }
}
