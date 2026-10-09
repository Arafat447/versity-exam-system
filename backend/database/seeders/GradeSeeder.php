<?php

namespace Database\Seeders;

use App\Models\Grade;
use Illuminate\Database\Seeder;

class GradeSeeder extends Seeder
{
    public function run(): void
    {
        $grades = [
            ['min_percentage' => 80.00, 'max_percentage' => 100.00, 'grade' => 'A+', 'grade_point' => 4.00, 'description' => 'Outstanding'],
            ['min_percentage' => 75.00, 'max_percentage' => 79.99,  'grade' => 'A',  'grade_point' => 3.75, 'description' => 'Excellent'],
            ['min_percentage' => 70.00, 'max_percentage' => 74.99,  'grade' => 'A-', 'grade_point' => 3.50, 'description' => 'Very Good'],
            ['min_percentage' => 65.00, 'max_percentage' => 69.99,  'grade' => 'B+', 'grade_point' => 3.25, 'description' => 'Good'],
            ['min_percentage' => 60.00, 'max_percentage' => 64.99,  'grade' => 'B',  'grade_point' => 3.00, 'description' => 'Satisfactory'],
            ['min_percentage' => 55.00, 'max_percentage' => 59.99,  'grade' => 'B-', 'grade_point' => 2.75, 'description' => 'Above Average'],
            ['min_percentage' => 50.00, 'max_percentage' => 54.99,  'grade' => 'C+', 'grade_point' => 2.50, 'description' => 'Average'],
            ['min_percentage' => 45.00, 'max_percentage' => 49.99,  'grade' => 'C',  'grade_point' => 2.25, 'description' => 'Below Average'],
            ['min_percentage' => 40.00, 'max_percentage' => 44.99,  'grade' => 'D',  'grade_point' => 2.00, 'description' => 'Pass'],
            ['min_percentage' => 0.00,  'max_percentage' => 39.99,  'grade' => 'F',  'grade_point' => 0.00, 'description' => 'Fail'],
        ];

        foreach ($grades as $g) {
            Grade::updateOrCreate(
                ['grade' => $g['grade']],
                $g
            );
        }
    }
}
