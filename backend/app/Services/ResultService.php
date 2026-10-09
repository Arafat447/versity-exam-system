<?php

namespace App\Services;

use App\Models\Exam;
use App\Models\ExamAttempt;
use App\Models\Grade;
use App\Models\Result;
use Carbon\Carbon;

class ResultService
{
    /**
     * Generates or updates the Result record for a finished/evaluated attempt.
     */
    public function generateResult(ExamAttempt $attempt): Result
    {
        $attempt->load(['exam', 'student']);
        $exam = $attempt->exam;

        $totalMarks = (float) $exam->total_marks;
        $obtainedMarks = (float) $attempt->total_marks_obtained;
        $percentage = $totalMarks > 0 ? ($obtainedMarks / $totalMarks) * 100 : 0.0;
        $percentage = round($percentage, 2);

        // Grade lookup
        $gradeMatch = Grade::where('min_percentage', '<=', $percentage)
            ->where('max_percentage', '>=', $percentage)
            ->first();

        $grade = $gradeMatch ? $gradeMatch->grade : 'F';
        $gradePoint = $gradeMatch ? (float) $gradeMatch->grade_point : 0.00;
        $status = $obtainedMarks >= (float) $exam->pass_marks ? 'pass' : 'fail';

        return Result::updateOrCreate(
            ['attempt_id' => $attempt->id],
            [
                'student_id' => $attempt->student_id,
                'exam_id' => $exam->id,
                'total_marks' => $totalMarks,
                'obtained_marks' => $obtainedMarks,
                'percentage' => $percentage,
                'grade' => $grade,
                'grade_point' => $gradePoint,
                'status' => $status,
                'published_at' => $exam->status === 'ended' ? Carbon::now() : null,
            ]
        );
    }

    /**
     * Publish all results for an exam.
     */
    public function publishExamResults(Exam $exam): int
    {
        $now = Carbon::now();
        $updated = Result::where('exam_id', $exam->id)->update([
            'published_at' => $now,
        ]);

        $exam->update(['status' => 'ended']);

        return $updated;
    }

    /**
     * Unpublish all results for an exam.
     */
    public function unpublishExamResults(Exam $exam): int
    {
        $updated = Result::where('exam_id', $exam->id)->update([
            'published_at' => null,
        ]);

        return $updated;
    }
}
