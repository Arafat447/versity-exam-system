<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class TeacherController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Teacher::with(['user', 'department', 'courses']);

        if ($request->has('department_id') && $request->department_id) {
            $query->where('department_id', $request->department_id);
        }

        $teachers = $query->orderBy('id', 'desc')->get();

        return response()->json($teachers);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'nullable|string|min:6',
            'department_id' => 'required|exists:departments,id',
            'employee_id' => 'required|string|unique:teachers,employee_id',
            'designation' => 'required|string|max:100',
        ]);

        $teacherRole = Role::where('name', 'teacher')->firstOrFail();

        $teacher = DB::transaction(function () use ($validated, $teacherRole) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password'] ?? 'teacher123'),
                'role_id' => $teacherRole->id,
            ]);

            return Teacher::create([
                'user_id' => $user->id,
                'department_id' => $validated['department_id'],
                'employee_id' => $validated['employee_id'],
                'designation' => $validated['designation'],
            ]);
        });

        $teacher->load(['user', 'department', 'courses']);

        return response()->json($teacher, 201);
    }

    public function show(Teacher $teacher): JsonResponse
    {
        $teacher->load(['user', 'department', 'courses.exams']);

        return response()->json($teacher);
    }

    public function update(Request $request, Teacher $teacher): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:users,email,' . $teacher->user_id,
            'password' => 'nullable|string|min:6',
            'department_id' => 'sometimes|exists:departments,id',
            'employee_id' => 'sometimes|string|unique:teachers,employee_id,' . $teacher->id,
            'designation' => 'sometimes|string|max:100',
        ]);

        DB::transaction(function () use ($validated, $teacher) {
            $userUpdates = [];
            if (isset($validated['name'])) $userUpdates['name'] = $validated['name'];
            if (isset($validated['email'])) $userUpdates['email'] = $validated['email'];
            if (!empty($validated['password'])) $userUpdates['password'] = Hash::make($validated['password']);

            if (!empty($userUpdates)) {
                $teacher->user->update($userUpdates);
            }

            $teacherUpdates = [];
            if (isset($validated['department_id'])) $teacherUpdates['department_id'] = $validated['department_id'];
            if (isset($validated['employee_id'])) $teacherUpdates['employee_id'] = $validated['employee_id'];
            if (isset($validated['designation'])) $teacherUpdates['designation'] = $validated['designation'];

            if (!empty($teacherUpdates)) {
                $teacher->update($teacherUpdates);
            }
        });

        return response()->json($teacher->fresh(['user', 'department', 'courses']));
    }

    public function destroy(Teacher $teacher): JsonResponse
    {
        $user = $teacher->user;
        $teacher->delete();
        if ($user) {
            $user->delete();
        }

        return response()->json(['message' => 'Teacher deleted successfully']);
    }
}
