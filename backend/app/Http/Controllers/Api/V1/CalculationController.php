<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalculateRequest;
use App\Http\Requests\FinalizeRequest;
use App\Http\Resources\CalculationRunResource;
use App\Models\CalculationRun;
use App\Models\SelectionPeriod;
use App\Services\AuditService;
use App\Services\PeriodService;
use App\Services\SelectionCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class CalculationController extends Controller
{
    public function __construct(
        private SelectionCalculationService $calculationService,
        private PeriodService $periodService,
        private AuditService $auditService
    ) {}

    public function calculate(CalculateRequest $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('calculate', $period);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Periode sudah difinalisasi dan tidak dapat dihitung ulang.',
            ], 409);
        }

        $run = $this->calculationService->calculate($period, $request->user());

        $this->auditService->log(
            $request->user(),
            'calculation.executed',
            'CalculationRun',
            $run->id,
            $period->id,
            ['method' => $run->method, 'period_revision' => $run->period_revision]
        );

        return response()->json([
            'message' => 'Perhitungan seleksi berhasil dijalankan.',
            'data' => new CalculationRunResource($run),
        ]);
    }

    public function results(SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('view', $period);

        $latestRun = $period->calculationRuns()
            ->with(['results', 'calculatedBy'])
            ->latest('id')
            ->first();

        $blockers = $this->calculationService->checkBlockers($period);

        $status = 'none';
        $isStale = false;

        if ($latestRun) {
            if ($period->isFinalized()) {
                $status = 'finalized';
            } elseif ((int) $latestRun->period_revision !== (int) $period->revision) {
                $status = 'stale';
                $isStale = true;
            } else {
                $status = 'current';
            }
        }

        return response()->json([
            'period' => [
                'id' => $period->id,
                'name' => $period->name,
                'academic_year' => $period->academic_year,
                'method' => $period->method,
                'quota' => $period->quota,
                'status' => $period->status,
                'revision' => $period->revision,
                'finalized_at' => $period->finalized_at?->toIso8601String(),
            ],
            'result_status' => $status,
            'is_stale' => $isStale,
            'blockers' => $blockers,
            'calculation_run' => $latestRun ? new CalculationRunResource($latestRun) : null,
        ]);
    }

    public function showRun(CalculationRun $calculationRun): JsonResponse
    {
        $period = $calculationRun->period;
        Gate::authorize('view', $period);

        $calculationRun->load(['results', 'calculatedBy']);

        return response()->json([
            'data' => new CalculationRunResource($calculationRun),
        ]);
    }

    public function finalize(FinalizeRequest $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('finalize', $period);

        $validated = $request->validated();
        $run = CalculationRun::findOrFail($validated['calculation_run_id']);

        $finalizedPeriod = $this->periodService->finalize($period, $run, $request->user());

        return response()->json([
            'message' => 'Periode seleksi berhasil difinalisasi dan dikunci.',
            'period' => [
                'id' => $finalizedPeriod->id,
                'status' => $finalizedPeriod->status,
                'finalized_at' => $finalizedPeriod->finalized_at?->toIso8601String(),
                'finalized_by' => $finalizedPeriod->finalized_by,
            ],
        ]);
    }
}

