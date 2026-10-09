<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Grade extends Model
{
    use HasFactory;

    protected $fillable = [
        'min_percentage',
        'max_percentage',
        'grade',
        'grade_point',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'min_percentage' => 'float',
            'max_percentage' => 'float',
            'grade_point' => 'float',
        ];
    }
}
