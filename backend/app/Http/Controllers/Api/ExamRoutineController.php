<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExamRoom;
use App\Models\ExamRoomAllocation;
use App\Models\ExamRoutine;
use App\Services\RoutineAllocationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExamRoutineController extends Controller
{
    public function __construct(private RoutineAllocationService $allocationService) {}

    public function index(Request $request): JsonResponse
    {
        $user  = $request->user();
        $query = ExamRoutine::with(['exam.course.department', 'creator', 'roomAllocations.room'])
            ->withCount('seatAllocations');

        if ($user->isTeacher()) {
            $query->where('created_by', $user->id);
        }

        if ($request->filled('exam_id')) {
            $query->where('exam_id', $request->exam_id);
        }

        $routines = $query->orderBy('exam_date', 'desc')->get();
        return response()->json($routines);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'exam_id'          => 'required|exists:exams,id',
            'title'            => 'required|string|max:255',
            'exam_date'        => 'required|date',
            'start_time'       => 'required|date_format:H:i',
            'end_time'         => 'required|date_format:H:i|after:start_time',
            'venue_building'   => 'nullable|string|max:100',
            'instructions'     => 'nullable|string',
            'rooms'            => 'required|array|min:1',
            'rooms.*.room_id'  => 'required|exists:exam_rooms,id',
            'rooms.*.capacity_used' => 'required|integer|min:1',
        ]);

        $validated['created_by'] = $request->user()->id;
        $rooms = $validated['rooms'];
        unset($validated['rooms']);

        $routine = ExamRoutine::create($validated);

        // Create room allocations
        foreach ($rooms as $index => $roomData) {
            ExamRoomAllocation::create([
                'routine_id'    => $routine->id,
                'room_id'       => $roomData['room_id'],
                'capacity_used' => $roomData['capacity_used'],
                'sort_order'    => $index,
            ]);
        }

        // Auto-allocate students
        $this->allocationService->allocate($routine);

        $routine->load(['exam.course.department', 'creator', 'roomAllocations.room']);
        $routine->loadCount('seatAllocations');

        return response()->json($routine, 201);
    }

    public function show(ExamRoutine $examRoutine): JsonResponse
    {
        $examRoutine->load([
            'exam.course.department',
            'creator',
            'roomAllocations.room',
            'roomAllocations.seatAllocations.student.user',
        ]);
        $examRoutine->loadCount('seatAllocations');

        return response()->json($examRoutine);
    }

    public function update(Request $request, ExamRoutine $examRoutine): JsonResponse
    {
        $validated = $request->validate([
            'title'          => 'sometimes|string|max:255',
            'exam_date'      => 'sometimes|date',
            'start_time'     => 'sometimes|date_format:H:i',
            'end_time'       => 'sometimes|date_format:H:i',
            'venue_building' => 'nullable|string|max:100',
            'instructions'   => 'nullable|string',
            'rooms'          => 'sometimes|array|min:1',
            'rooms.*.room_id'        => 'required_with:rooms|exists:exam_rooms,id',
            'rooms.*.capacity_used'  => 'required_with:rooms|integer|min:1',
        ]);

        $rooms = $validated['rooms'] ?? null;
        unset($validated['rooms']);

        $examRoutine->update($validated);

        if ($rooms !== null) {
            // Replace room allocations
            ExamRoomAllocation::where('routine_id', $examRoutine->id)->delete();
            foreach ($rooms as $index => $roomData) {
                ExamRoomAllocation::create([
                    'routine_id'    => $examRoutine->id,
                    'room_id'       => $roomData['room_id'],
                    'capacity_used' => $roomData['capacity_used'],
                    'sort_order'    => $index,
                ]);
            }
            // Re-run allocation
            $this->allocationService->allocate($examRoutine);
        }

        $examRoutine->load(['exam.course.department', 'creator', 'roomAllocations.room']);
        return response()->json($examRoutine->fresh());
    }

    public function destroy(ExamRoutine $examRoutine): JsonResponse
    {
        $examRoutine->delete();
        return response()->json(['message' => 'Routine deleted successfully.']);
    }

    public function publish(ExamRoutine $examRoutine): JsonResponse
    {
        $examRoutine->update(['status' => 'published']);
        return response()->json([
            'message' => 'Routine published successfully.',
            'routine' => $examRoutine->fresh(),
        ]);
    }

    public function unpublish(ExamRoutine $examRoutine): JsonResponse
    {
        $examRoutine->update(['status' => 'draft']);
        return response()->json([
            'message' => 'Routine moved to draft.',
            'routine' => $examRoutine->fresh(),
        ]);
    }

    public function autoAllocate(ExamRoutine $examRoutine): JsonResponse
    {
        $result = $this->allocationService->allocate($examRoutine);
        return response()->json($result);
    }

    public function seatChart(ExamRoutine $examRoutine): JsonResponse
    {
        $examRoutine->load([
            'exam.course.department',
            'roomAllocations' => function ($q) {
                $q->orderBy('sort_order', 'asc')->with([
                    'room',
                    'seatAllocations.student.user',
                ]);
            },
        ]);

        return response()->json($examRoutine);
    }

    /**
     * Student's own seat for a published routine
     */
    public function myRoutines(Request $request): JsonResponse
    {
        $user    = $request->user();
        $student = $user->student;

        if (!$student) {
            return response()->json(['message' => 'Student profile not found.'], 404);
        }

        $seatAllocations = \App\Models\StudentSeatAllocation::with([
            'routine.exam.course',
            'roomAllocation.room',
        ])
            ->where('student_id', $student->id)
            ->whereHas('routine', fn ($q) => $q->where('status', 'published'))
            ->get();

        return response()->json($seatAllocations);
    }
}
