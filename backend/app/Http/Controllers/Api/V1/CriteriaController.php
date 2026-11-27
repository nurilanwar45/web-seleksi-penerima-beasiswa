<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateCriteriaBatchRequest;
use App\Http\Resources\CriterionResource;
use App\Models\SelectionPeriod;
use App\Services\AuditService;
use App\Services\PeriodService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CriteriaController extends Controller
{
    public function __construct(
        private PeriodService $periodService,
        private AuditService $auditService
    ) {}

    public function index(SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('view', $period);

        $criteria = $period->criteria()->orderBy('sort_order')->get();

        return response()->json([
            'data' => CriterionResource::collection($criteria),
            'period_revision' => $period->revision,
        ]);
    }

    public function batchUpdate(UpdateCriteriaBatchRequest $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('update', $period);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Kriteria dan bobot tidak dapat diubah karena periode sudah difinalisasi.',
            ], 409);
        }

        $validated = $request->validated();
        $items = $validated['criteria'];

        // Verify unique codes within payload
        $codes = array_map(fn ($c) => strtoupper(trim($c['code'])), $items);
        if (count($codes) !== count(array_unique($codes))) {
            return response()->json([
                'message' => 'Kode kriteria dalam satu periode harus unik.',
                'errors' => ['criteria' => ['Terdapat kode kriteria yang duplikat.']],
            ], 422);
        }

        $updatedCriteria = DB::transaction(function () use ($period, $items) {
            $lockedPeriod = SelectionPeriod::lockForUpdate()->findOrFail($period->id);

            if ($lockedPeriod->isFinalized()) {
                abort(409, 'Periode seleksi sudah difinalisasi.');
            }

            $existingCriteria = $lockedPeriod->criteria()->get()->keyBy('id');

            foreach ($items as $idx => $item) {
                $payload = [
                    'code' => strtoupper(trim($item['code'])),
                    'name' => trim($item['name']),
                    'type' => $item['type'],
                    'weight_percent' => $item['weight_percent'],
                    'unit' => $item['unit'] ?? null,
                    'min_value' => $item['min_value'] ?? null,
                    'max_value' => $item['max_value'] ?? null,
                    'integer_only' => (bool) ($item['integer_only'] ?? false),
                    'sort_order' => $item['sort_order'] ?? ($idx + 1),
                ];

                if (!empty($item['id'])) {
                    if (!$existingCriteria->has($item['id'])) {
                        abort(422, "Kriteria ID {$item['id']} tidak termasuk dalam periode seleksi ini.");
                    }
                    $existingCriteria->get($item['id'])->update($payload);
                } else {
                    $lockedPeriod->criteria()->create($payload);
                }
            }

            $this->periodService->incrementRevision($lockedPeriod);

            return $lockedPeriod->criteria()->orderBy('sort_order')->get();
        });

        $this->auditService->log(
            $request->user(),
            'criteria.batch_updated',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['count' => count($items)]
        );

        return response()->json([
            'message' => 'Kriteria dan bobot berhasil disimpan.',
            'data' => CriterionResource::collection($updatedCriteria),
            'period_revision' => $period->fresh()->revision,
        ]);
    }
}

