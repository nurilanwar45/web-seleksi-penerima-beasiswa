<?php

namespace App\Services;

use App\Exceptions\CalculationBlockedException;
use App\Models\CalculationResult;
use App\Models\CalculationRun;
use App\Models\SelectionPeriod;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class SelectionCalculationService
{
    public function __construct(
        private SawCalculator $sawCalculator,
        private TopsisCalculator $topsisCalculator,
    ) {}

    /**
     * Validate preconditions and return structured blockers (if any) without throwing.
     *
     * @return array<int, array{code: string, message: string, details?: array}>
     */
    public function checkBlockers(SelectionPeriod $period): array
    {
        $blockers = [];

        if (empty($period->method)) {
            $blockers[] = [
                'code' => 'METHOD_NOT_SELECTED',
                'message' => 'Pilih metode perhitungan (SAW atau TOPSIS) terlebih dahulu.',
            ];
        }

        if ((int) $period->quota < 1) {
            $blockers[] = [
                'code' => 'INVALID_QUOTA',
                'message' => 'Kuota penerima harus bilangan bulat minimal 1.',
            ];
        }

        $criteria = $period->criteria()->orderBy('sort_order')->get();
        if ($criteria->isEmpty()) {
            $blockers[] = [
                'code' => 'NO_CRITERIA',
                'message' => 'Kriteria seleksi belum tersedia untuk periode ini.',
            ];
        } else {
            $totalWeight = (float) $criteria->sum('weight_percent');
            if (abs($totalWeight - 100.0) > 0.01) {
                $blockers[] = [
                    'code' => 'INVALID_WEIGHT_SUM',
                    'message' => "Total bobot kriteria belum 100% (saat ini: {$totalWeight}%).",
                    'details' => ['current_sum' => $totalWeight],
                ];
            }
        }

        $applications = $period->applications()->with(['student', 'assessments'])->get();
        if ($applications->isEmpty()) {
            $blockers[] = [
                'code' => 'NO_APPLICATIONS',
                'message' => 'Belum ada peserta mahasiswa yang terdaftar pada periode ini.',
            ];

            return $blockers;
        }

        if ($criteria->isNotEmpty()) {
            $incompleteStudents = [];
            $zeroCostParticipants = [];

            foreach ($applications as $application) {
                $assessmentsByCriterion = $application->assessments->keyBy('criterion_id');
                $missingCriteria = [];

                foreach ($criteria as $criterion) {
                    $assessment = $assessmentsByCriterion->get($criterion->id);
                    if (!$assessment || $assessment->value === null) {
                        $missingCriteria[] = $criterion->code;
                        continue;
                    }

                    // Check zero value on cost criteria (e.g. parent income = 0)
                    if ($criterion->type === 'cost' && (float) $assessment->value == 0.0) {
                        $zeroCostParticipants[] = [
                            'application_id' => $application->id,
                            'student_id' => $application->student->id,
                            'nim' => $application->student->nim,
                            'name' => $application->student->name,
                            'criterion_code' => $criterion->code,
                            'criterion_name' => $criterion->name,
                        ];
                    }
                }

                if (!empty($missingCriteria)) {
                    $incompleteStudents[] = [
                        'application_id' => $application->id,
                        'nim' => $application->student->nim,
                        'name' => $application->student->name,
                        'missing_criteria' => $missingCriteria,
                    ];
                }
            }

            if (!empty($incompleteStudents)) {
                $names = implode(', ', array_map(fn ($s) => "{$s['name']} ({$s['nim']})", array_slice($incompleteStudents, 0, 5)));
                $extra = count($incompleteStudents) > 5 ? ' dan lainnya' : '';
                $blockers[] = [
                    'code' => 'INCOMPLETE_ASSESSMENTS',
                    'message' => "Terdapat nilai mahasiswa yang belum lengkap: {$names}{$extra}.",
                    'details' => ['students' => $incompleteStudents],
                ];
            }

            if (!empty($zeroCostParticipants)) {
                $affectedList = implode(', ', array_map(
                    fn ($p) => "{$p['name']} ({$p['nim']} - {$p['criterion_name']})",
                    $zeroCostParticipants
                ));
                $blockers[] = [
                    'code' => 'ZERO_COST_VALUE',
                    'message' => "Aturan penghasilan/biaya nol belum ditentukan. Peserta terdampak: {$affectedList}. Perhitungan diblokir hingga nilai atau kebijakan ditentukan.",
                    'details' => ['affected_participants' => $zeroCostParticipants],
                ];
            }
        }

        return $blockers;
    }

    /**
     * Validate and perform calculation for a selection period.
     */
    public function calculate(SelectionPeriod $period, User $user): CalculationRun
    {
        $blockers = $this->checkBlockers($period);
        if (!empty($blockers)) {
            $first = $blockers[0];
            throw new CalculationBlockedException($first['message'], [
                'code' => $first['code'],
                'blockers' => $blockers,
            ]);
        }

        // Load data ordered consistently
        $period->load([
            'criteria' => fn ($q) => $q->orderBy('sort_order'),
            'applications.student',
            'applications.assessments',
        ]);

        $criteria = $period->criteria;
        $applications = $period->applications->sortBy(fn ($app) => $app->student->name)->values();

        // Build matrix and config
        $matrix = [];
        $criteriaConfig = [];

        foreach ($criteria as $criterion) {
            $criteriaConfig[$criterion->id] = [
                'type' => $criterion->type,
                'weight_percent' => (float) $criterion->weight_percent,
                'code' => $criterion->code,
                'name' => $criterion->name,
                'unit' => $criterion->unit,
            ];
        }

        foreach ($applications as $application) {
            $matrix[$application->id] = [];
            foreach ($criteria as $criterion) {
                $assessment = $application->assessments
                    ->where('criterion_id', $criterion->id)
                    ->first();
                $matrix[$application->id][$criterion->id] = (float) $assessment->value;
            }
        }

        $inputSnapshot = [];
        foreach ($applications as $application) {
            $inputSnapshot[] = [
                'application_id' => $application->id,
                'student' => [
                    'id' => $application->student->id,
                    'nim' => $application->student->nim,
                    'name' => $application->student->name,
                    'study_program' => $application->student->study_program,
                ],
                'values' => $matrix[$application->id],
            ];
        }

        $configSnapshot = [
            'method' => $period->method,
            'quota' => $period->quota,
            'criteria' => $criteriaConfig,
        ];

        $method = $period->method;
        $calculationResult = match ($method) {
            'SAW' => $this->sawCalculator->calculate($matrix, $criteriaConfig, $period->quota),
            'TOPSIS' => $this->topsisCalculator->calculate($matrix, $criteriaConfig, $period->quota),
            default => throw new CalculationBlockedException("Metode perhitungan '{$method}' tidak didukung."),
        };

        return DB::transaction(function () use ($period, $user, $method, $inputSnapshot, $configSnapshot, $calculationResult, $applications) {
            $run = CalculationRun::create([
                'selection_period_id' => $period->id,
                'period_revision' => $period->revision,
                'method' => $method,
                'quota_snapshot' => $period->quota,
                'input_snapshot' => $inputSnapshot,
                'configuration_snapshot' => $configSnapshot,
                'calculation_details' => $calculationResult,
                'algorithm_version' => '1.0',
                'calculated_by' => $user->id,
                'calculated_at' => now(),
            ]);

            // Sort applicationIds by rank asc, then student name asc for deterministic storage
            $sortedAppIds = array_keys($calculationResult['scores']);
            usort($sortedAppIds, function ($a, $b) use ($calculationResult, $applications) {
                $rankCmp = $calculationResult['ranks'][$a] <=> $calculationResult['ranks'][$b];
                if ($rankCmp !== 0) {
                    return $rankCmp;
                }
                $appA = $applications->firstWhere('id', $a);
                $appB = $applications->firstWhere('id', $b);

                return strcmp($appA?->student?->name ?? '', $appB?->student?->name ?? '');
            });

            foreach ($sortedAppIds as $applicationId) {
                $application = $applications->firstWhere('id', $applicationId);
                $score = $calculationResult['scores'][$applicationId];

                CalculationResult::create([
                    'calculation_run_id' => $run->id,
                    'application_id' => $applicationId,
                    'student_identity_snapshot' => [
                        'id' => $application->student->id,
                        'nim' => $application->student->nim,
                        'name' => $application->student->name,
                        'study_program' => $application->student->study_program,
                    ],
                    'score' => $score,
                    'rank' => $calculationResult['ranks'][$applicationId],
                    'recommendation_status' => $calculationResult['recommendations'][$applicationId],
                ]);
            }

            $run->load('results');

            return $run;
        });
    }
}
