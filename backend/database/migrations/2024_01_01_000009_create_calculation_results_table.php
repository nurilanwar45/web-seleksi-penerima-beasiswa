<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('calculation_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('calculation_run_id')->constrained('calculation_runs')->cascadeOnDelete();
            $table->foreignId('application_id')->nullable()->constrained('applications')->nullOnDelete();
            $table->jsonb('student_identity_snapshot');
            $table->decimal('score', 20, 10);
            $table->integer('rank');
            $table->string('recommendation_status');
            $table->timestamps();

            $table->unique(['calculation_run_id', 'application_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calculation_results');
    }
};
