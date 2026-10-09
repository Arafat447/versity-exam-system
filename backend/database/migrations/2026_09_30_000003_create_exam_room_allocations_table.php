<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exam_room_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('routine_id')->constrained('exam_routines')->onDelete('cascade');
            $table->foreignId('room_id')->constrained('exam_rooms')->onDelete('cascade');
            $table->integer('capacity_used');  // how many students allowed in this room for this exam
            $table->integer('sort_order')->default(0); // ordering: room 401 first, 402 second...
            $table->timestamps();

            $table->unique(['routine_id', 'room_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_room_allocations');
    }
};
