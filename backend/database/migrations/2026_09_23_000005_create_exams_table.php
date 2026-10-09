<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained('courses')->onDelete('cascade');
            $table->foreignId('created_by')->constrained('users')->onDelete('cascade');
            $table->string('title');
            $table->enum('type', ['midterm', 'final', 'quiz', 'class_test'])->default('midterm');
            $table->integer('total_marks');
            $table->integer('pass_marks');
            $table->integer('duration_minutes');
            $table->dateTime('scheduled_at');
            $table->enum('status', ['draft', 'published', 'ongoing', 'ended'])->default('draft');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exams');
    }
};
