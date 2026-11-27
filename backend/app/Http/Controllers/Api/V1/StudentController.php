<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreStudentRequest;
use App\Http\Requests\UpdateStudentRequest;
use App\Http\Resources\StudentResource;
use App\Models\Student;
use App\Services\AuditService;
use App\Services\CsvExportService;
use App\Services\PeriodService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class StudentController extends Controller
{
    public function __construct(
        private AuditService $auditService,
        private CsvExportService $csvExportService,
        private PeriodService $periodService
    ) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Student::class);

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $search = trim((string) $request->input('search', ''));

        $query = Student::query()->orderBy('name');

        if ($search !== '') {
            $likeOp = config('database.default') === 'pgsql' ? 'ILIKE' : 'LIKE';
            $query->where(function ($q) use ($search, $likeOp) {
                $q->where('name', $likeOp, "%{$search}%")
                    ->orWhere('nim', $likeOp, "%{$search}%")
                    ->orWhere('study_program', $likeOp, "%{$search}%");
            });
        }

        $students = $query->paginate($perPage);

        return response()->json([
            'data' => StudentResource::collection($students->items()),
            'meta' => [
                'current_page' => $students->currentPage(),
                'last_page' => $students->lastPage(),
                'per_page' => $students->perPage(),
                'total' => $students->total(),
            ],
        ]);
    }

    public function store(StoreStudentRequest $request): JsonResponse
    {
        Gate::authorize('create', Student::class);

        $student = Student::create($request->validated());

        // Immediately enroll student so they appear on the assessment screen without extra period steps
        $this->periodService->syncStudentToActiveWorkspace($student, $request->user());

        $this->auditService->log(
            $request->user(),
            'student.created',
            'Student',
            $student->id,
            null,
            ['nim' => $student->nim]
        );

        return response()->json([
            'message' => 'Data mahasiswa berhasil ditambahkan.',
            'data' => new StudentResource($student),
        ], 201);
    }

    public function show(Student $student): JsonResponse
    {
        Gate::authorize('view', $student);

        return response()->json([
            'data' => new StudentResource($student),
        ]);
    }

    public function update(UpdateStudentRequest $request, Student $student): JsonResponse
    {
        Gate::authorize('update', $student);

        $student->update($request->validated());

        $this->auditService->log(
            $request->user(),
            'student.updated',
            'Student',
            $student->id,
            null,
            ['nim' => $student->nim]
        );

        return response()->json([
            'message' => 'Data mahasiswa berhasil diperbarui.',
            'data' => new StudentResource($student->fresh()),
        ]);
    }

    public function destroy(Request $request, Student $student): JsonResponse
    {
        Gate::authorize('delete', $student);

        // Restrict deletion if student is registered in any period (especially finalized)
        $hasFinalizedApplication = $student->applications()
            ->whereHas('period', fn ($q) => $q->where('status', 'finalized'))
            ->exists();

        if ($hasFinalizedApplication) {
            return response()->json([
                'message' => 'Mahasiswa tidak dapat dihapus karena terdaftar pada periode seleksi yang sudah difinalisasi.',
            ], 409);
        }

        $studentId = $student->id;
        $nim = $student->nim;

        DB::transaction(function () use ($student) {
            $applications = $student->applications()->with('period')->get();
            $affectedPeriodIds = [];

            foreach ($applications as $application) {
                if ($application->period && !$application->period->isFinalized()) {
                    $affectedPeriodIds[$application->selection_period_id] = $application->period;
                }
                $application->delete();
            }

            foreach ($affectedPeriodIds as $affectedPeriod) {
                $this->periodService->incrementRevision($affectedPeriod);
            }

            $student->delete();
        });

        $this->auditService->log(
            $request->user(),
            'student.deleted',
            'Student',
            $studentId,
            null,
            ['nim' => $nim]
        );

        return response()->json([
            'message' => 'Data mahasiswa berhasil dihapus.',
        ]);
    }

    public function exportCsv(Request $request): Response
    {
        Gate::authorize('viewAny', Student::class);

        $students = Student::query()->orderBy('nim')->get();

        $headers = ['NIM', 'Nama Lengkap', 'Program Studi', 'Tanggal Dibuat'];
        $rows = $students->map(fn ($s) => [
            $s->nim,
            $s->name,
            $s->study_program,
            $s->created_at?->toIso8601String() ?? '',
        ])->all();

        $csv = $this->csvExportService->generate($headers, $rows);

        $this->auditService->log($request->user(), 'student.exported_csv', 'Student');

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="data-mahasiswa.csv"',
        ]);
    }
}

