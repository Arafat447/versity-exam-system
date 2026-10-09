<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grades', function (Blueprint $table) {
            $table->id();
            $table->decimal('min_percentage', 5, 2);
            $table->decimal('max_percentage', 5, 2);
            $table->string('grade', 5);
            $table->decimal('grade_point', 3, 2);
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attempt_id')->constrained('exam_attempts')->onDelete('cascade');
            $table->foreignId('student_id')->constrained('students')->onDelete('cascade');
            $table->foreignId('exam_id')->constrained('exams')->onDelete('cascade');
            $table->decimal('total_marks', 6, 2);
            $table->decimal('obtained_marks', 6, 2);
            $table->decimal('percentage', 5, 2);
            $table->string('grade', 5);
            $table->decimal('grade_point', 3, 2);
            $table->enum('status', ['pass', 'fail']);
            $table->dateTime('published_at')->nullable();
            $table->timestamps();

            $table->unique('attempt_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('results');
        Schema::dropIfExists('grades');
    }
};
