<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Course::with(['department', 'teacher.user'])->withCount('exams');

        if ($request->has('department_id') && $request->department_id) {
            $query->where('department_id', $request->department_id);
        }

        if ($request->has('teacher_id') && $request->teacher_id) {
            $query->where('teacher_id', $request->teacher_id);
        }

        $courses = $query->orderBy('name')->get();

        return response()->json($courses);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'department_id' => 'required|exists:departments,id',
            'teacher_id' => 'nullable|exists:teachers,id',
            'code' => 'required|string|max:50|unique:courses,code',
            'name' => 'required|string|max:255',
            'credit_hours' => 'required|numeric|min:0.5|max:10',
            'semester' => 'required|string|max:50',
        ]);

        $course = Course::create($validated);
        $course->load(['department', 'teacher.user']);

        return response()->json($course, 201);
    }

    public function show(Course $course): JsonResponse
    {
        $course->load(['department', 'teacher.user', 'exams.creator']);
        $course->loadCount('exams');

        return response()->json($course);
    }

    public function update(Request $request, Course $course): JsonResponse
    {
        $validated = $request->validate([
            'department_id' => 'sometimes|exists:departments,id',
            'teacher_id' => 'nullable|exists:teachers,id',
            'code' => 'sometimes|string|max:50|unique:courses,code,' . $course->id,
            'name' => 'sometimes|string|max:255',
            'credit_hours' => 'sometimes|numeric|min:0.5|max:10',
            'semester' => 'sometimes|string|max:50',
        ]);

        $course->update($validated);

        return response()->json($course->fresh(['department', 'teacher.user']));
    }

    public function destroy(Course $course): JsonResponse
    {
        $course->delete();

        return response()->json(['message' => 'Course deleted successfully']);
    }
}
