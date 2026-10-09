<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_seat_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('routine_id')->constrained('exam_routines')->onDelete('cascade');
            $table->foreignId('room_allocation_id')->constrained('exam_room_allocations')->onDelete('cascade');
            $table->foreignId('student_id')->constrained('students')->onDelete('cascade');
            $table->string('seat_number')->nullable(); // e.g. "A1", "B3"
            $table->timestamps();

            $table->unique(['routine_id', 'student_id']); // one student can only be in one room per routine
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_seat_allocations');
    }
};
