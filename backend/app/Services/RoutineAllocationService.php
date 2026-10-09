<?php

namespace App\Services;

use App\Models\ExamRoutine;
use App\Models\Student;
use App\Models\StudentSeatAllocation;

class RoutineAllocationService
{
    /**
     * Auto-allocate students into rooms for a given exam routine.
     * Students are fetched based on the exam's course department,
     * sorted by student_id alphabetically, then distributed across
     * rooms in sort_order, respecting each room's capacity_used.
     */
    public function allocate(ExamRoutine $routine): array
    {
        // Load routine with its room allocations and the exam's course
        $routine->load(['exam.course', 'roomAllocations.room']);

        $exam   = $routine->exam;
        $course = $exam->course;

        if (!$course) {
            return ['allocated' => 0, 'message' => 'Exam has no associated course.'];
        }

        // Fetch students in this department, sorted by student_id
        $students = Student::with('user')
            ->where('department_id', $course->department_id)
            ->orderBy('student_id', 'asc')
            ->get();

        if ($students->isEmpty()) {
            return ['allocated' => 0, 'message' => 'No students found for this department.'];
        }

        // Delete existing seat allocations for this routine
        StudentSeatAllocation::where('routine_id', $routine->id)->delete();

        $roomAllocations = $routine->roomAllocations;
        $studentQueue    = $students->values(); // re-index
        $studentIndex    = 0;
        $totalAllocated  = 0;

        foreach ($roomAllocations as $roomAlloc) {
            $capacity = $roomAlloc->capacity_used;

            for ($seat = 1; $seat <= $capacity; $seat++) {
                if ($studentIndex >= $studentQueue->count()) {
                    break; // no more students
                }

                $student = $studentQueue[$studentIndex];

                StudentSeatAllocation::create([
                    'routine_id'        => $routine->id,
                    'room_allocation_id' => $roomAlloc->id,
                    'student_id'        => $student->id,
                    'seat_number'       => (string) $seat,
                ]);

                $studentIndex++;
                $totalAllocated++;
            }
        }

        return [
            'allocated' => $totalAllocated,
            'total_students' => $students->count(),
            'message' => "Allocated {$totalAllocated} of {$students->count()} students.",
        ];
    }
}
