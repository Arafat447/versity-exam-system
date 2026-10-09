<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class StudentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Student::with(['user', 'department']);

        if ($request->has('department_id') && $request->department_id) {
            $query->where('department_id', $request->department_id);
        }

        if ($request->has('batch') && $request->batch) {
            $query->where('batch', $request->batch);
        }

        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('student_id', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        $students = $query->orderBy('id', 'desc')->get();

        return response()->json($students);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'nullable|string|min:6',
            'department_id' => 'required|exists:departments,id',
            'student_id' => 'required|string|unique:students,student_id',
            'batch' => 'required|string|max:50',
            'semester' => 'required|string|max:50',
        ]);

        $studentRole = Role::where('name', 'student')->firstOrFail();

        $student = DB::transaction(function () use ($validated, $studentRole) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password'] ?? 'student123'),
                'role_id' => $studentRole->id,
            ]);

            return Student::create([
                'user_id' => $user->id,
                'department_id' => $validated['department_id'],
                'student_id' => $validated['student_id'],
                'batch' => $validated['batch'],
                'semester' => $validated['semester'],
            ]);
        });

        $student->load(['user', 'department']);

        return response()->json($student, 201);
    }

    public function show(Student $student): JsonResponse
    {
        $student->load(['user', 'department', 'attempts.exam.course', 'results.exam']);

        return response()->json($student);
    }

    public function update(Request $request, Student $student): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:users,email,' . $student->user_id,
            'password' => 'nullable|string|min:6',
            'department_id' => 'sometimes|exists:departments,id',
            'student_id' => 'sometimes|string|unique:students,student_id,' . $student->id,
            'batch' => 'sometimes|string|max:50',
            'semester' => 'sometimes|string|max:50',
        ]);

        DB::transaction(function () use ($validated, $student) {
            $userUpdates = [];
            if (isset($validated['name'])) $userUpdates['name'] = $validated['name'];
            if (isset($validated['email'])) $userUpdates['email'] = $validated['email'];
            if (!empty($validated['password'])) $userUpdates['password'] = Hash::make($validated['password']);

            if (!empty($userUpdates)) {
                $student->user->update($userUpdates);
            }

            $studentUpdates = [];
            if (isset($validated['department_id'])) $studentUpdates['department_id'] = $validated['department_id'];
            if (isset($validated['student_id'])) $studentUpdates['student_id'] = $validated['student_id'];
            if (isset($validated['batch'])) $studentUpdates['batch'] = $validated['batch'];
            if (isset($validated['semester'])) $studentUpdates['semester'] = $validated['semester'];

            if (!empty($studentUpdates)) {
                $student->update($studentUpdates);
            }
        });

        return response()->json($student->fresh(['user', 'department']));
    }

    public function destroy(Student $student): JsonResponse
    {
        $user = $student->user;
        $student->delete();
        if ($user) {
            $user->delete();
        }

        return response()->json(['message' => 'Student deleted successfully']);
    }
}
