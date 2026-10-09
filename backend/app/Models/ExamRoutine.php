<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamRoutine extends Model
{
    use HasFactory;

    protected $fillable = [
        'exam_id',
        'created_by',
        'title',
        'exam_date',
        'start_time',
        'end_time',
        'venue_building',
        'instructions',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'exam_date' => 'date',
        ];
    }

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function roomAllocations(): HasMany
    {
        return $this->hasMany(ExamRoomAllocation::class, 'routine_id')->orderBy('sort_order', 'asc');
    }

    public function seatAllocations(): HasMany
    {
        return $this->hasMany(StudentSeatAllocation::class, 'routine_id');
    }
}
