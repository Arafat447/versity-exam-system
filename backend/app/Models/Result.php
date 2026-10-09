<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Result extends Model
{
    use HasFactory;

    protected $fillable = [
        'attempt_id',
        'student_id',
        'exam_id',
        'total_marks',
        'obtained_marks',
        'percentage',
        'grade',
        'grade_point',
        'status',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'total_marks' => 'float',
            'obtained_marks' => 'float',
            'percentage' => 'float',
            'grade_point' => 'float',
            'published_at' => 'datetime',
        ];
    }

    public function attempt(): BelongsTo
    {
        return $this->belongsTo(ExamAttempt::class, 'attempt_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }
}
