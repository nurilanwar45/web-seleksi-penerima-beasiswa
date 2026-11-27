<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreApplicationRequest;
use App\Http\Resources\ApplicationResource;
use App\Models\Application;
use App\Models\SelectionPeriod;
use App\Services\AuditService;
use App\Services\PeriodService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ApplicationController extends Controller
{
    public function __construct(
        private PeriodService $periodService,
        private AuditService $auditService
    ) {}

    public function index(SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('view', $period);

        $applications = $period->applications()
            ->with(['student', 'assessments'])
            ->get()
            ->sortBy(fn ($a) => $a->student->name)
            ->values();

        return response()->json([
            'data' => ApplicationResource::collection($applications),
        ]);
    }

    public function store(StoreApplicationRequest $request, SelectionPeriod $period): JsonResponse
    {
        Gate::authorize('manage', $period);

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Peserta tidak dapat ditambahkan karena periode sudah difinalisasi.',
            ], 409);
        }

        $validated = $request->validated();

        $application = DB::transaction(function () use ($period, $validated) {
            $lockedPeriod = SelectionPeriod::lockForUpdate()->findOrFail($period->id);
            if ($lockedPeriod->isFinalized()) {
                abort(409, 'Periode seleksi sudah difinalisasi.');
            }

            $application = Application::create([
                'selection_period_id' => $lockedPeriod->id,
                'student_id' => $validated['student_id'],
            ]);

            $this->periodService->incrementRevision($lockedPeriod);

            return $application->load('student');
        });

        $this->auditService->log(
            $request->user(),
            'application.created',
            'Application',
            $application->id,
            $period->id,
            ['student_id' => $application->student_id]
        );

        return response()->json([
            'message' => 'Mahasiswa berhasil didaftarkan sebagai peserta periode seleksi.',
            'data' => new ApplicationResource($application),
        ], 201);
    }

    public function destroy(Request $request, SelectionPeriod $period, Application $application): JsonResponse
    {
        Gate::authorize('manage', $period);

        if ((int) $application->selection_period_id !== (int) $period->id) {
            return response()->json([
                'message' => 'Peserta tidak termasuk dalam periode seleksi ini.',
            ], 404);
        }

        if ($period->isFinalized()) {
            return response()->json([
                'message' => 'Peserta tidak dapat dihapus karena periode sudah difinalisasi.',
            ], 409);
        }

        $appId = $application->id;
        $studentId = $application->student_id;

        DB::transaction(function () use ($period, $application) {
            $lockedPeriod = SelectionPeriod::lockForUpdate()->findOrFail($period->id);
            if ($lockedPeriod->isFinalized()) {
                abort(409, 'Periode seleksi sudah difinalisasi.');
            }

            $application->delete();
            $this->periodService->incrementRevision($lockedPeriod);
        });

        $this->auditService->log(
            $request->user(),
            'application.deleted',
            'Application',
            $appId,
            $period->id,
            ['student_id' => $studentId]
        );

        return response()->json([
            'message' => 'Peserta berhasil dihapus dari periode seleksi.',
        ]);
    }
}

