<?php

namespace App\Services;

use App\Models\Application;
use App\Models\CalculationRun;
use App\Models\SelectionPeriod;
use App\Models\Student;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class PeriodService
{
    public function __construct(
        private AuditService $auditService
    ) {}

    /**
     * Seed default 6 scholarship SAW criteria onto a period if it has none.
     */
    public function seedDefaultCriteria(SelectionPeriod $period): void
    {
        if ($period->criteria()->exists()) {
            return;
        }

        $defaults = [
            [
                'code' => 'C1',
                'name' => 'IPK',
                'type' => 'benefit',
                'weight_percent' => 30.0000,
                'unit' => 'skala 0–4',
                'min_value' => 0,
                'max_value' => 4,
                'integer_only' => false,
                'sort_order' => 1,
            ],
            [
                'code' => 'C2',
                'name' => 'Penghasilan orang tua',
                'type' => 'cost',
                'weight_percent' => 20.0000,
                'unit' => 'rupiah/bulan',
                'min_value' => 0,
                'max_value' => null,
                'integer_only' => false,
                'sort_order' => 2,
            ],
            [
                'code' => 'C3',
                'name' => 'Keaktifan organisasi',
                'type' => 'benefit',
                'weight_percent' => 10.0000,
                'unit' => 'skor 1–5',
                'min_value' => 1,
                'max_value' => 5,
                'integer_only' => true,
                'sort_order' => 3,
            ],
            [
                'code' => 'C4',
                'name' => 'Prestasi akademik/nonakademik',
                'type' => 'benefit',
                'weight_percent' => 15.0000,
                'unit' => 'skor 1–5',
                'min_value' => 1,
                'max_value' => 5,
                'integer_only' => true,
                'sort_order' => 4,
            ],
            [
                'code' => 'C5',
                'name' => 'Jumlah tanggungan orang tua',
                'type' => 'benefit',
                'weight_percent' => 15.0000,
                'unit' => 'orang',
                'min_value' => 1,
                'max_value' => null,
                'integer_only' => true,
                'sort_order' => 5,
            ],
            [
                'code' => 'C6',
                'name' => 'Nilai wawancara',
                'type' => 'benefit',
                'weight_percent' => 10.0000,
                'unit' => 'skor 0–100',
                'min_value' => 0,
                'max_value' => 100,
                'integer_only' => true,
                'sort_order' => 6,
            ],
        ];

        foreach ($defaults as $item) {
            $period->criteria()->create($item);
        }
    }

    /**
     * Ensure a single default active workspace period exists for immediate student assessment.
     */
    public function ensureDefaultWorkspacePeriod(?User $actor = null): ?SelectionPeriod
    {
        $period = SelectionPeriod::query()->latest('id')->first();
        if ($period) {
            return $period;
        }

        $creator = $actor ?? User::query()->where('role', 'admin')->first();
        if (!$creator) {
            return null;
        }

        return DB::transaction(function () use ($creator) {
            $year = (int) date('Y');
            $period = SelectionPeriod::create([
                'name' => 'Seleksi Beasiswa SAW',
                'academic_year' => "{$year}/" . ($year + 1),
                'method' => 'SAW',
                'quota' => 5,
                'status' => 'assessment',
                'revision' => 0,
                'created_by' => $creator->id,
            ]);

            $this->seedDefaultCriteria($period);

            $assessorIds = User::query()->where('role', 'assessor')->pluck('id')->all();
            if (!empty($assessorIds)) {
                $period->assessors()->syncWithoutDetaching($assessorIds);
            }

            $this->syncAllStudentsToPeriod($period);

            return $period;
        });
    }

    /**
     * Enroll a single student into the active editable workspace period.
     */
    public function syncStudentToActiveWorkspace(Student $student, ?User $actor = null): ?Application
    {
        $period = SelectionPeriod::query()
            ->where('status', '!=', 'finalized')
            ->latest('id')
            ->first();

        if (!$period && SelectionPeriod::query()->doesntExist()) {
            $period = $this->ensureDefaultWorkspacePeriod($actor);
        }

        if (!$period || $period->isFinalized()) {
            return null;
        }

        $application = Application::firstOrCreate([
            'selection_period_id' => $period->id,
            'student_id' => $student->id,
        ]);

        if ($application->wasRecentlyCreated) {
            $this->incrementRevision($period);
        }

        return $application;
    }

    /**
     * Ensure all students in master table are enrolled in the given non-finalized period.
     */
    public function syncAllStudentsToPeriod(SelectionPeriod $period): void
    {
        if ($period->isFinalized()) {
            return;
        }

        $enrolledStudentIds = $period->applications()->pluck('student_id')->all();
        $missingStudentIds = Student::query()
            ->when(!empty($enrolledStudentIds), fn ($q) => $q->whereNotIn('id', $enrolledStudentIds))
            ->pluck('id');

        if ($missingStudentIds->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($period, $missingStudentIds) {
            foreach ($missingStudentIds as $studentId) {
                Application::firstOrCreate([
                    'selection_period_id' => $period->id,
                    'student_id' => $studentId,
                ]);
            }
            $this->incrementRevision($period);
        });
    }

    /**
     * Transition period to assessment status.
     */
    public function transitionToAssessment(SelectionPeriod $period, User $actor): SelectionPeriod
    {
        if (!$period->isDraft()) {
            abort(422, 'Periode hanya bisa dialihkan ke penilaian dari status draft.');
        }

        $period->update(['status' => 'assessment']);

        $this->auditService->log(
            $actor,
            'period.status_changed',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['from' => 'draft', 'to' => 'assessment']
        );

        return $period->fresh();
    }

    /**
     * Transition period back to draft.
     */
    public function transitionToDraft(SelectionPeriod $period, User $actor): SelectionPeriod
    {
        if (!$period->isAssessment()) {
            abort(422, 'Periode hanya bisa dikembalikan ke draft dari status penilaian.');
        }

        $period->update(['status' => 'draft']);

        $this->auditService->log(
            $actor,
            'period.status_changed',
            'SelectionPeriod',
            $period->id,
            $period->id,
            ['from' => 'assessment', 'to' => 'draft']
        );

        return $period->fresh();
    }

    /**
     * Increment revision when configuration changes.
     */
    public function incrementRevision(SelectionPeriod $period): void
    {
        $period->increment('revision');
    }

    /**
     * Finalize a period using a calculation run.
     */
    public function finalize(SelectionPeriod $period, CalculationRun $run, User $actor): SelectionPeriod
    {
        return DB::transaction(function () use ($period, $run, $actor) {
            // Lock the period row
            $period = SelectionPeriod::lockForUpdate()->find($period->id);

            if ($period->isFinalized()) {
                abort(422, 'Periode seleksi sudah difinalisasi.');
            }

            if (!$period->isAssessment()) {
                abort(422, 'Periode seleksi harus dalam status penilaian untuk difinalisasi.');
            }

            // Check run belongs to period
            if ($run->selection_period_id !== $period->id) {
                abort(422, 'Hasil perhitungan tidak sesuai dengan periode seleksi.');
            }

            // Check run matches current revision
            if ($run->period_revision !== $period->revision) {
                abort(409, 'Konfigurasi periode telah berubah sejak perhitungan terakhir. Silakan hitung ulang.');
            }

            $period->update([
                'status' => 'finalized',
                'finalized_by' => $actor->id,
                'finalized_at' => now(),
            ]);

            $this->auditService->log(
                $actor,
                'period.finalized',
                'SelectionPeriod',
                $period->id,
                $period->id,
                ['calculation_run_id' => $run->id]
            );

            return $period->fresh();
        });
    }
}
