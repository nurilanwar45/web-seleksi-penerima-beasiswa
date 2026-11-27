<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SelectionPeriod;
use App\Models\Student;
use App\Services\PeriodService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private PeriodService $periodService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $periodId = $request->input('period_id');

        if (!$periodId && SelectionPeriod::query()->doesntExist()) {
            $this->periodService->ensureDefaultWorkspacePeriod($user);
        }

        $periodQuery = SelectionPeriod::query();
        if ($user->isAssessor()) {
            $periodQuery->whereHas('assessors', fn ($q) => $q->where('user_id', $user->id));
        }

        $period = $periodId
            ? (clone $periodQuery)->find($periodId)
            : (clone $periodQuery)->latest('id')->first();

        if ($period) {
            $this->periodService->syncAllStudentsToPeriod($period);
        }

        $totalStudents = Student::count();

        if (!$period) {
            return response()->json([
                'data' => [
                    'period' => null,
                    'summary' => [
                        'total_students' => $totalStudents,
                        'total_participants' => 0,
                        'total_criteria' => 0,
                        'students_complete' => 0,
                        'total_weight' => 0,
                    ],
                    'criteria' => [],
                    'students' => Student::orderBy('name')->limit(4)->get()->map(fn ($s) => [
                        'id' => $s->id,
                        'nim' => $s->nim,
                        'name' => $s->name,
                        'program' => $s->study_program,
                    ]),
                ],
            ]);
        }

        $criteria = $period->criteria()->orderBy('sort_order')->get();
        $applications = $period->applications()->with(['student', 'assessments'])->get();

        $criteriaCount = $criteria->count();
        $studentsComplete = 0;

        foreach ($applications as $app) {
            if ($criteriaCount === 0) {
                continue;
            }
            $filledCount = $app->assessments->whereNotNull('value')->count();
            if ($filledCount >= $criteriaCount) {
                $studentsComplete++;
            }
        }

        $totalWeight = (float) $criteria->sum('weight_percent');

        return response()->json([
            'data' => [
                'period' => [
                    'id' => $period->id,
                    'name' => $period->name,
                    'academic_year' => $period->academic_year,
                    'status' => $period->status,
                    'method' => $period->method,
                    'quota' => $period->quota,
                ],
                'summary' => [
                    'total_students' => $applications->count() > 0 ? $applications->count() : $totalStudents,
                    'total_master_students' => $totalStudents,
                    'total_participants' => $applications->count(),
                    'total_criteria' => $criteriaCount,
                    'students_complete' => $studentsComplete,
                    'total_weight' => round($totalWeight, 2),
                ],
                'criteria' => $criteria->map(fn ($c) => [
                    'id' => $c->id,
                    'code' => $c->code,
                    'name' => $c->name,
                    'type' => $c->type,
                    'weight' => (float) $c->weight_percent,
                ]),
                'students' => $applications->take(4)->map(fn ($app) => [
                    'id' => $app->student->id,
                    'nim' => $app->student->nim,
                    'name' => $app->student->name,
                    'program' => $app->student->study_program,
                ])->values(),
            ],
        ]);
    }
}

