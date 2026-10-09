<?php

namespace App\Services;

use App\Models\Answer;
use App\Models\ExamAttempt;
use App\Models\Question;
use App\Models\QuestionOption;

class EvaluationService
{
    protected ResultService $resultService;

    public function __construct(ResultService $resultService)
    {
        $this->resultService = $resultService;
    }

    /**
     * Auto-evaluates all MCQ and True/False answers for an attempt.
     * Strictly automatic with no teacher override.
     */
    public function autoEvaluateAttempt(ExamAttempt $attempt): void
    {
        $attempt->load(['exam.questions.options', 'answers']);
        $questions = $attempt->exam->questions;
        $totalObtained = 0.0;
        $hasPendingWritten = false;

        foreach ($questions as $question) {
            $answer = $attempt->answers->firstWhere('question_id', $question->id);

            if ($question->type === 'mcq' || $question->type === 'true_false') {
                if ($answer && $answer->selected_option_id) {
                    $selectedOption = QuestionOption::find($answer->selected_option_id);
                    $isCorrect = $selectedOption && (bool) $selectedOption->is_correct;
                    $marksObtained = $isCorrect ? (float) $question->marks : 0.0;

                    $answer->update([
                        'is_correct' => $isCorrect,
                        'marks_obtained' => $marksObtained,
                    ]);
                    $totalObtained += $marksObtained;
                } else {
                    // Unanswered MCQ
                    if ($answer) {
                        $answer->update([
                            'is_correct' => false,
                            'marks_obtained' => 0.0,
                        ]);
                    } else {
                        Answer::create([
                            'attempt_id' => $attempt->id,
                            'question_id' => $question->id,
                            'selected_option_id' => null,
                            'is_correct' => false,
                            'marks_obtained' => 0.0,
                        ]);
                    }
                }
            } elseif ($question->type === 'written') {
                if ($answer && $answer->marks_obtained !== null) {
                    $totalObtained += (float) $answer->marks_obtained;
                } else {
                    $hasPendingWritten = true;
                }
            }
        }

        $newStatus = $hasPendingWritten ? 'submitted' : 'evaluated';
        $attempt->update([
            'status' => $newStatus,
            'total_marks_obtained' => $totalObtained,
        ]);

        if ($newStatus === 'evaluated') {
            $this->resultService->generateResult($attempt);
        }
    }

    /**
     * Teacher grading for written questions only.
     */
    public function gradeWrittenQuestions(ExamAttempt $attempt, array $evaluations): void
    {
        $attempt->load(['exam.questions', 'answers']);

        foreach ($evaluations as $eval) {
            $question = $attempt->exam->questions->firstWhere('id', $eval['question_id']);
            // Only allow grading written questions manually!
            if ($question && $question->type === 'written') {
                $marks = min((float) ($eval['marks_obtained'] ?? 0), (float) $question->marks);
                Answer::updateOrCreate(
                    [
                        'attempt_id' => $attempt->id,
                        'question_id' => $question->id,
                    ],
                    [
                        'marks_obtained' => $marks,
                        'is_correct' => $marks >= ($question->marks / 2),
                        'teacher_feedback' => $eval['feedback'] ?? null,
                    ]
                );
            }
        }

        // Recalculate total marks
        $attempt->refresh();
        $attempt->load('answers');
        $totalObtained = $attempt->answers->sum('marks_obtained');

        // Check if all questions now have marks_obtained
        $unscoredWritten = $attempt->exam->questions()
            ->where('type', 'written')
            ->whereDoesntHave('answers', function ($q) use ($attempt) {
                $q->where('attempt_id', $attempt->id)->whereNotNull('marks_obtained');
            })
            ->exists();

        $status = $unscoredWritten ? 'submitted' : 'evaluated';

        $attempt->update([
            'status' => $status,
            'total_marks_obtained' => $totalObtained,
        ]);

        if ($status === 'evaluated') {
            $this->resultService->generateResult($attempt);
        }
    }
}
