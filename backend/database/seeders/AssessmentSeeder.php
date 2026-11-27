<?php

namespace Database\Seeders;

use App\Models\Assessment;
use App\Models\SelectionPeriod;
use App\Models\User;
use Illuminate\Database\Seeder;

class AssessmentSeeder extends Seeder
{
    public function run(): void
    {
        $period = SelectionPeriod::with(['criteria', 'applications.student'])->firstOrFail();
        $admin = User::where('role', 'admin')->firstOrFail();

        $sampleScoresByNim = [
            'SIM-001' => ['C1' => 3.85, 'C2' => 2500000, 'C3' => 4, 'C4' => 4, 'C5' => 3, 'C6' => 82],
            'SIM-002' => ['C1' => 3.50, 'C2' => 4000000, 'C3' => 3, 'C4' => 3, 'C5' => 2, 'C6' => 75],
            'SIM-003' => ['C1' => 3.92, 'C2' => 1500000, 'C3' => 5, 'C4' => 5, 'C5' => 4, 'C6' => 90],
            'SIM-004' => ['C1' => 3.60, 'C2' => 3000000, 'C3' => 2, 'C4' => 4, 'C5' => 2, 'C6' => 70],
            'SIM-005' => ['C1' => 3.78, 'C2' => 2000000, 'C3' => 4, 'C4' => 3, 'C5' => 5, 'C6' => 85],
            'SIM-006' => ['C1' => 3.45, 'C2' => 3500000, 'C3' => 3, 'C4' => 5, 'C5' => 3, 'C6' => 78],
        ];

        $criteriaByCode = $period->criteria->keyBy('code');

        foreach ($period->applications as $application) {
            $nim = $application->student->nim;
            $scores = $sampleScoresByNim[$nim] ?? [];

            foreach ($scores as $code => $value) {
                $criterion = $criteriaByCode->get($code);
                if (!$criterion) {
                    continue;
                }

                Assessment::updateOrCreate(
                    [
                        'application_id' => $application->id,
                        'criterion_id' => $criterion->id,
                    ],
                    [
                        'value' => $value,
                        'updated_by' => $admin->id,
                    ]
                );
            }
        }
    }
}

