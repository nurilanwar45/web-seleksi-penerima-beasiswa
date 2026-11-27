<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('calculation_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('selection_period_id')->constrained('selection_periods')->cascadeOnDelete();
            $table->integer('period_revision');
            $table->string('method');
            $table->integer('quota_snapshot');
            $table->jsonb('input_snapshot');
            $table->jsonb('configuration_snapshot');
            $table->jsonb('calculation_details');
            $table->string('algorithm_version');
            $table->foreignId('calculated_by')->constrained('users');
            $table->timestamp('calculated_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calculation_runs');
    }
};
