<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExamRoom;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExamRoomController extends Controller
{
    public function index(): JsonResponse
    {
        $rooms = ExamRoom::orderBy('room_number', 'asc')->get();
        return response()->json($rooms);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'room_number' => 'required|string|max:50|unique:exam_rooms,room_number',
            'building'    => 'nullable|string|max:100',
            'capacity'    => 'required|integer|min:1|max:500',
            'description' => 'nullable|string|max:255',
        ]);

        $room = ExamRoom::create($validated);
        return response()->json($room, 201);
    }

    public function show(ExamRoom $examRoom): JsonResponse
    {
        return response()->json($examRoom);
    }

    public function update(Request $request, ExamRoom $examRoom): JsonResponse
    {
        $validated = $request->validate([
            'room_number' => 'sometimes|string|max:50|unique:exam_rooms,room_number,' . $examRoom->id,
            'building'    => 'nullable|string|max:100',
            'capacity'    => 'sometimes|integer|min:1|max:500',
            'description' => 'nullable|string|max:255',
        ]);

        $examRoom->update($validated);
        return response()->json($examRoom->fresh());
    }

    public function destroy(ExamRoom $examRoom): JsonResponse
    {
        $examRoom->delete();
        return response()->json(['message' => 'Room deleted successfully.']);
    }
}
