<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamRoomAllocation extends Model
{
    use HasFactory;

    protected $fillable = [
        'routine_id',
        'room_id',
        'capacity_used',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'capacity_used' => 'integer',
            'sort_order'    => 'integer',
        ];
    }

    public function routine(): BelongsTo
    {
        return $this->belongsTo(ExamRoutine::class, 'routine_id');
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(ExamRoom::class, 'room_id');
    }

    public function seatAllocations(): HasMany
    {
        return $this->hasMany(StudentSeatAllocation::class, 'room_allocation_id');
    }
}
