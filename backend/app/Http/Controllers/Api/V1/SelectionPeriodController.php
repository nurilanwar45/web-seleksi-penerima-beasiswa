<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSelectionPeriodRequest;
use App\Http\Requests\UpdateSelectionPeriodRequest;
use App\Http\Resources\SelectionPeriodResource;
use App\Http\Resources\UserResource;
use App\Models\Criterion;
use App\Models\SelectionPeriod;
use App\Models\User;
use App\Services\AuditService;
use App\Services\PeriodService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class SelectionPeriodController extends Controller
{
    public function __construct(
        private PeriodService $periodService,
        private AuditService $auditService
    ) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', SelectionPeriod::class);

        $user = $request->user();

        if (SelectionPeriod::query()->doesntExist()) {
            $this->periodService->ensureDefaultWorkspacePeriod($user);
        }

        $query = SelectionPeriod::query()
            ->withCount(['criteria', 'applications'])
            ->orderByDesc('created_at');

        if ($user->isAssessor()) {
            $query->whereHas('assessors', fn ($q) => $q->where('user_id', $user->id));
        }

        $periods = $query->get();

        return response()->json([
            'data' => SelectionPeriodResource::collection($periods),
        ]);
    }

    public function store(StoreSelectionPeriodRequest $request): JsonResponse
    {
        Gate::authorize('create', SelectionPeriod::class);

        $validated = $request->validated();
        $user = $request->user();

        $period = DB::transaction(function () use ($validated, $user) {
            $sourcePeriod = !empty($validated['copy_from_period_id'])
                ? SelectionPeriod::with('criteria')->findOrFail($validated['copy_from_period_id'])
                : null;

            $period = SelectionPeriod::create([
                'name' => trim($validated['name']),
                'academic_year' => trim($validated['academic_year']),
                'method' => $validated['method'] ?? $sourcePeriod?->method ?? null,
                'quota' => $validated['quota'] ?? $sourcePeriod?->quota ?? 1,
                'status' => 'draft',
                'revision' => 0,
                'created_by' => $user->id,
            ]);

            if ($sourcePeriod && $sourcePeriod->criteria->isNotEmpty()) {
                foreach ($sourcePeriod->criteria as $criterion) {
                    Criterion::create([
                        'selection_period_id' => $period->id,
                        'code' => $criterion->code,
                        'name' => $criterion->name,
                        'type' => $criterion->type,
                        'weight_percent' => $criterion->weight_percent,
                        'unit' => $criterion->unit,
                        'min_value' => $criterion->min_value,
                        'max_value' => $criterion->max_value,
                        'integer_only' => $criterion->integer_only,
                        'sort_order' => $criterion->sort_order,
                    ]);
                }
            } else {
                $this->periodService->seedDefaultCriteria($period);
            }

            return $period;
        });

        $period->loadCount(['criteria', 'applications'])->load('criteria');

        $this->auditService->log(
            $user,
            'period.created',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['copied_from' => $validated['copy_from_period_id'] ?? null]
        );

        return response()->json([
            'message' => 'Periode seleksi berhasil dibuat.',
            'data' => new SelectionPeriodResource($period),
        ], 201);
    }

    public function show(SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('view', $period);

        $period->loadCount(['criteria', 'applications'])
            ->load(['criteria', 'assessors', 'creator']);

        return response()->json([
            'data' => new SelectionPeriodResource($period),
        ]);
    }

    public function update(UpdateSelectionPeriodRequest $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('update', $period);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Periode seleksi yang sudah difinalisasi tidak dapat diubah.',
            ], 409);
        }

        $validated = $request->validated();

        DB::transaction(function () use ($period, $validated) {
            $period = SelectionPeriod::lockForUpdate()->findOrFail($period->id);
            if ($period->isFinalized()) {
                abort(409, 'Periode seleksi sudah difinalisasi.');
            }

            $affectsResult = (array_key_exists('method', $validated) && $validated['method'] !== $period->method)
                || (array_key_exists('quota', $validated) && (int) $validated['quota'] !== (int) $period->quota);

            $period->update($validated);

            if ($affectsResult) {
                $this->periodService->incrementRevision($period);
            }
        });

        $period->refresh()->loadCount(['criteria', 'applications']);

        $this->auditService->log(
            $request->user(),
            'period.updated',
            'SelectionPeriod',
            $period->id,
            $period->id
        );

        return response()->json([
            'message' => 'Periode seleksi berhasil diperbarui.',
            'data' => new SelectionPeriodResource($period),
        ]);
    }

    public function transition(Request $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('manage', $period);

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:draft,assessment'],
        ]);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Periode yang sudah difinalisasi tidak dapat dibuka kembali.',
            ], 409);
        }

        $updated = match ($validated['status']) {
            'assessment' => $this->periodService->transitionToAssessment($period, $request->user()),
            'draft' => $this->periodService->transitionToDraft($period, $request->user()),
        };

        $updated->loadCount(['criteria', 'applications']);

        return response()->json([
            'message' => 'Status periode seleksi berhasil diubah.',
            'data' => new SelectionPeriodResource($updated),
        ]);
    }

    public function assessors(SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('view', $period);

        $assessors = $period->assessors()->orderBy('name')->get();

        return response()->json([
            'data' => UserResource::collection($assessors),
        ]);
    }

    public function assignAssessor(Request $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('manage', $period);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Periode yang sudah difinalisasi tidak dapat diubah.',
            ], 409);
        }

        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $assessor = User::findOrFail($validated['user_id']);
        if (!$assessor->isAssessor()) {
            return response()->json([
                'message' => 'Hanya akun dengan peran penilai yang dapat ditugaskan.',
            ], 422);
        }

        $period->assessors()->syncWithoutDetaching([$assessor->id]);

        $this->auditService->log(
            $request->user(),
            'period.assessor_assigned',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['assessor_id' => $assessor->id]
        );

        return response()->json([
            'message' => 'Penilai berhasil ditugaskan.',
            'data' => new UserResource($assessor),
        ], 201);
    }

    public function removeAssessor(Request $request, SelectionPeriod $period, ?User $user = null): JsonResponse
    {
        Gate::authorize('manage', $period);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Periode yang sudah difinalisasi tidak dapat diubah.',
            ], 409);
        }

        $userId = $user?->id ?? $request->input('user_id');
        if (!$userId) {
            return response()->json([
                'message' => 'ID penilai wajib disertakan.',
            ], 422);
        }

        $period->assessors()->detach($userId);

        $this->auditService->log(
            $request->user(),
            'period.assessor_removed',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['assessor_id' => (int) $userId]
        );

        return response()->json([
            'message' => 'Penilai berhasil dilepaskan dari periode.',
        ]);
    }
}

