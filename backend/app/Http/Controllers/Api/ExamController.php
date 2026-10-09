<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Exam;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExamController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Exam::with(['course.department', 'creator'])->withCount(['questions', 'attempts']);

        // If teacher, can filter by created_by or view their department/courses
        if ($user->isTeacher()) {
            if ($request->has('my_exams') || !$user->isAdmin()) {
                $query->where('created_by', $user->id);
            }
        }

        if ($request->has('course_id') && $request->course_id) {
            $query->where('course_id', $request->course_id);
        }

        if ($request->has('status') && $request->status) {
            $query->where('status', $request->status);
        }

        $exams = $query->orderBy('scheduled_at', 'desc')->get();

        return response()->json($exams);
    }

    public function studentAvailable(Request $request): JsonResponse
    {
        $user = $request->user();
        $student = $user->student;

        if (!$student) {
            return response()->json(['message' => 'Student profile not found.'], 404);
        }

        // Available exams for student's department courses that are published or ongoing
        $exams = Exam::with(['course.department', 'course.teacher.user'])
            ->whereHas('course', function ($q) use ($student) {
                $q->where('department_id', $student->department_id);
            })
            ->whereIn('status', ['published', 'ongoing', 'ended'])
            ->with(['attempts' => function ($q) use ($student) {
                $q->where('student_id', $student->id);
            }])
            ->orderBy('scheduled_at', 'asc')
            ->get();

        return response()->json($exams);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'course_id' => 'required|exists:courses,id',
            'title' => 'required|string|max:255',
            'type' => 'required|in:midterm,final,quiz,class_test',
            'total_marks' => 'required|integer|min:1',
            'pass_marks' => 'required|integer|min:1|lte:total_marks',
            'duration_minutes' => 'required|integer|min:1|max:300',
            'scheduled_at' => 'required|date',
            'status' => 'nullable|in:draft,published',
        ]);

        $validated['created_by'] = $request->user()->id;
        $validated['status'] = $validated['status'] ?? 'draft';

        $exam = Exam::create($validated);
        $exam->load(['course.department', 'creator']);

        return response()->json($exam, 201);
    }

    public function show(Request $request, Exam $exam): JsonResponse
    {
        $user = $request->user();

        // If student, check if they can see questions (hide is_correct)
        if ($user->isStudent()) {
            $exam->load([
                'course.department',
                'questions' => function ($q) {
                    $q->orderBy('order', 'asc');
                },
                'questions.options' => function ($q) {
                    $q->select('id', 'question_id', 'option_text'); // omit is_correct for students
                },
            ]);
        } else {
            // Admin or Teacher sees full details including is_correct
            $exam->load([
                'course.department',
                'creator',
                'questions' => function ($q) {
                    $q->orderBy('order', 'asc');
                },
                'questions.options',
                'attempts.student.user',
                'results',
            ]);
            $exam->loadCount(['questions', 'attempts']);
        }

        return response()->json($exam);
    }

    public function update(Request $request, Exam $exam): JsonResponse
    {
        $validated = $request->validate([
            'course_id' => 'sometimes|exists:courses,id',
            'title' => 'sometimes|string|max:255',
            'type' => 'sometimes|in:midterm,final,quiz,class_test',
            'total_marks' => 'sometimes|integer|min:1',
            'pass_marks' => 'sometimes|integer|min:1',
            'duration_minutes' => 'sometimes|integer|min:1|max:300',
            'scheduled_at' => 'sometimes|date',
            'status' => 'sometimes|in:draft,published,ongoing,ended',
        ]);

        $exam->update($validated);

        return response()->json($exam->fresh(['course.department', 'creator']));
    }

    public function publish(Exam $exam): JsonResponse
    {
        $exam->update(['status' => 'published']);

        return response()->json([
            'message' => 'Exam published successfully',
            'exam' => $exam->fresh(),
        ]);
    }

    public function unpublish(Exam $exam): JsonResponse
    {
        $exam->update(['status' => 'draft']);

        return response()->json([
            'message' => 'Exam moved to draft',
            'exam' => $exam->fresh(),
        ]);
    }

    public function destroy(Exam $exam): JsonResponse
    {
        $exam->delete();

        return response()->json(['message' => 'Exam deleted successfully']);
    }
}
