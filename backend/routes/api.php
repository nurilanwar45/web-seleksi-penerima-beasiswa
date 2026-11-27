<?php

use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\V1\ApplicationController;
use App\Http\Controllers\Api\V1\AssessmentController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CalculationController;
use App\Http\Controllers\Api\V1\CriteriaController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ExportController;
use App\Http\Controllers\Api\V1\SelectionPeriodController;
use App\Http\Controllers\Api\V1\StudentController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::prefix('v1')->middleware('auth:sanctum')->group(function () {
    // Current authenticated user
    Route::get('/me', [AuthController::class, 'me']);

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Users (admin only enforced via policy + middleware)
    Route::middleware('role:admin')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::get('/users/{user}', [UserController::class, 'show']);
        Route::patch('/users/{user}', [UserController::class, 'update']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
    });

    // Students
    Route::get('/students/export/csv', [StudentController::class, 'exportCsv']);
    Route::get('/students', [StudentController::class, 'index']);
    Route::post('/students', [StudentController::class, 'store']);
    Route::get('/students/{student}', [StudentController::class, 'show']);
    Route::patch('/students/{student}', [StudentController::class, 'update']);
    Route::delete('/students/{student}', [StudentController::class, 'destroy']);

    // Selection Periods
    Route::get('/selection-periods', [SelectionPeriodController::class, 'index']);
    Route::post('/selection-periods', [SelectionPeriodController::class, 'store']);
    Route::get('/selection-periods/{period}', [SelectionPeriodController::class, 'show']);
    Route::patch('/selection-periods/{period}', [SelectionPeriodController::class, 'update']);
    Route::post('/selection-periods/{period}/transition', [SelectionPeriodController::class, 'transition']);

    // Assessors per period
    Route::get('/selection-periods/{period}/assessors', [SelectionPeriodController::class, 'assessors']);
    Route::post('/selection-periods/{period}/assessors', [SelectionPeriodController::class, 'assignAssessor']);
    Route::delete('/selection-periods/{period}/assessors/{user}', [SelectionPeriodController::class, 'removeAssessor']);
    Route::delete('/selection-periods/{period}/assessors', [SelectionPeriodController::class, 'removeAssessor']);

    // Criteria per period
    Route::get('/selection-periods/{period}/criteria', [CriteriaController::class, 'index']);
    Route::put('/selection-periods/{period}/criteria', [CriteriaController::class, 'batchUpdate']);

    // Applications (participants) per period
    Route::get('/selection-periods/{period}/applications', [ApplicationController::class, 'index']);
    Route::post('/selection-periods/{period}/applications', [ApplicationController::class, 'store']);
    Route::delete('/selection-periods/{period}/applications/{application}', [ApplicationController::class, 'destroy']);

    // Assessments matrix per period
    Route::get('/selection-periods/{period}/assessments', [AssessmentController::class, 'index']);
    Route::put('/selection-periods/{period}/assessments', [AssessmentController::class, 'batchUpdate']);

    // Calculation & Results
    Route::post('/selection-periods/{period}/calculate', [CalculationController::class, 'calculate']);
    Route::get('/selection-periods/{period}/results', [CalculationController::class, 'results']);
    Route::post('/selection-periods/{period}/finalize', [CalculationController::class, 'finalize']);
    Route::get('/selection-periods/{period}/export/results-csv', [ExportController::class, 'resultsCsv']);

    Route::get('/calculation-runs/{calculationRun}', [CalculationController::class, 'showRun']);
});

