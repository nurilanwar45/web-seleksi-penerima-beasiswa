<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('criteria', function (Blueprint $table) {
            $table->id();
            $table->foreignId('selection_period_id')->constrained('selection_periods')->cascadeOnDelete();
            $table->string('code');
            $table->string('name');
            $table->string('type'); // benefit or cost
            $table->decimal('weight_percent', 8, 4);
            $table->string('unit')->nullable();
            $table->decimal('min_value', 15, 4)->nullable();
            $table->decimal('max_value', 15, 4)->nullable();
            $table->boolean('integer_only')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['selection_period_id', 'code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('criteria');
    }
};
