<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('criterion_id')->constrained('criteria')->cascadeOnDelete();
            $table->decimal('value', 15, 4)->nullable();
            $table->foreignId('updated_by')->constrained('users');
            $table->timestamps();

            $table->unique(['application_id', 'criterion_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessments');
    }
};
