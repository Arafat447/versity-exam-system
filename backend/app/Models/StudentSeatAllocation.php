<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentSeatAllocation extends Model
{
    use HasFactory;

    protected $fillable = [
        'routine_id',
        'room_allocation_id',
        'student_id',
        'seat_number',
    ];

    public function routine(): BelongsTo
    {
        return $this->belongsTo(ExamRoutine::class, 'routine_id');
    }

    public function roomAllocation(): BelongsTo
    {
        return $this->belongsTo(ExamRoomAllocation::class, 'room_allocation_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'student_id');
    }
}
