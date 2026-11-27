<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\BatchAssessmentRequest;
use App\Http\Resources\CriterionResource;
use App\Models\Application;
use App\Models\Assessment;
use App\Models\Criterion;
use App\Models\SelectionPeriod;
use App\Services\AuditService;
use App\Services\PeriodService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AssessmentController extends Controller
{
    public function __construct(
        private PeriodService $periodService,
        private AuditService $auditService
    ) {}

    public function index(SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('view', $period);

        $this->periodService->syncAllStudentsToPeriod($period);

        $criteria = $period->criteria()->orderBy('sort_order')->get();
        $applications = $period->applications()
            ->with(['student', 'assessments.updatedByUser'])
            ->get()
            ->sortBy(fn ($a) => $a->student->name)
            ->values();

        $rows = $applications->map(function (Application $application) use ($criteria) {
            $assessmentsByCriterion = $application->assessments->keyBy('criterion_id');
            $scores = [];
            $lastUpdatedAt = null;
            $lastUpdatedBy = null;

            foreach ($criteria as $criterion) {
                $assessment = $assessmentsByCriterion->get($criterion->id);
                $scores[$criterion->id] = ($assessment && $assessment->value !== null)
                    ? (float) $assessment->value
                    : null;

                if ($assessment && $assessment->updated_at && ($lastUpdatedAt === null || $assessment->updated_at->gt($lastUpdatedAt))) {
                    $lastUpdatedAt = $assessment->updated_at;
                    $lastUpdatedBy = $assessment->updatedByUser ? [
                        'id' => $assessment->updatedByUser->id,
                        'name' => $assessment->updatedByUser->name,
                    ] : null;
                }
            }

            return [
                'application_id' => $application->id,
                'student' => [
                    'id' => $application->student->id,
                    'nim' => $application->student->nim,
                    'name' => $application->student->name,
                    'study_program' => $application->student->study_program,
                ],
                'scores' => $scores,
                'last_updated_by' => $lastUpdatedBy,
                'last_updated_at' => $lastUpdatedAt?->toIso8601String(),
            ];
        });

        return response()->json([
            'period' => [
                'id' => $period->id,
                'name' => $period->name,
                'status' => $period->status,
                'revision' => $period->revision,
            ],
            'criteria' => CriterionResource::collection($criteria),
            'rows' => $rows,
        ]);
    }

    public function batchUpdate(BatchAssessmentRequest $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('update', [Assessment::class, $period]);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Nilai tidak dapat diubah karena periode seleksi sudah difinalisasi.',
            ], 409);
        }

        $validated = $request->validated();
        $clientRevision = (int) $validated['revision'];
        $items = $validated['assessments'];
        $actor = $request->user();

        // Pre-validate cross-period ownership and criterion rules before transaction
        $validApplications = $period->applications()->pluck('id')->flip();
        $criteriaMap = $period->criteria()->get()->keyBy('id');

        $validationErrors = [];
        foreach ($items as $index => $item) {
            $appId = (int) $item['application_id'];
            $critId = (int) $item['criterion_id'];
            $rawVal = $item['value'] ?? null;

            if (!$validApplications->has($appId)) {
                $validationErrors["assessments.{$index}.application_id"] = [
                    "Peserta ID {$appId} tidak termasuk dalam periode seleksi ini.",
                ];
                continue;
            }

            if (!$criteriaMap->has($critId)) {
                $validationErrors["assessments.{$index}.criterion_id"] = [
                    "Kriteria ID {$critId} tidak termasuk dalam periode seleksi ini.",
                ];
                continue;
            }

            if ($rawVal === null || $rawVal === '') {
                continue;
            }

            /** @var Criterion $criterion */
            $criterion = $criteriaMap->get($critId);
            $numVal = (float) $rawVal;

            if ($criterion->min_value !== null && $numVal < (float) $criterion->min_value) {
                $validationErrors["assessments.{$index}.value"] = [
                    "{$criterion->name}: nilai minimal adalah " . (float) $criterion->min_value . '.',
                ];
            }

            if ($criterion->max_value !== null && $numVal > (float) $criterion->max_value) {
                $validationErrors["assessments.{$index}.value"] = [
                    "{$criterion->name}: nilai maksimal adalah " . (float) $criterion->max_value . '.',
                ];
            }

            if ($criterion->integer_only && floor($numVal) != $numVal) {
                $validationErrors["assessments.{$index}.value"] = [
                    "{$criterion->name}: nilai harus berupa bilangan bulat.",
                ];
            }
        }

        if (!empty($validationErrors)) {
            return response()->json([
                'message' => 'Terdapat nilai penilaian yang tidak valid.',
                'errors' => $validationErrors,
            ], 422);
        }

        $newRevision = DB::transaction(function () use ($period, $clientRevision, $items, $actor) {
            $lockedPeriod = SelectionPeriod::lockForUpdate()->findOrFail($period->id);

            if ($lockedPeriod->isFinalized()) {
                abort(409, 'Periode seleksi sudah difinalisasi.');
            }

            if ((int) $lockedPeriod->revision !== $clientRevision) {
                abort(409, 'Data telah diperbarui oleh pengguna lain. Muat ulang data terbaru sebelum menyimpan.');
            }

            foreach ($items as $item) {
                $val = $item['value'] ?? null;

                Assessment::updateOrCreate(
                    [
                        'application_id' => (int) $item['application_id'],
                        'criterion_id' => (int) $item['criterion_id'],
                    ],
                    [
                        'value' => $val === '' ? null : $val,
                        'updated_by' => $actor->id,
                    ]
                );
            }

            $this->periodService->incrementRevision($lockedPeriod);

            return $lockedPeriod->fresh()->revision;
        });

        $this->auditService->log(
            $actor,
            'assessment.batch_updated',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['count' => count($items), 'new_revision' => $newRevision]
        );

        return response()->json([
            'message' => 'Nilai penilaian berhasil disimpan.',
            'revision' => $newRevision,
            'updated_by' => [
                'id' => $actor->id,
                'name' => $actor->name,
            ],
        ]);
    }
}

