<?php

namespace Database\Seeders;

use App\Models\Criterion;
use App\Models\SelectionPeriod;
use App\Models\User;
use Illuminate\Database\Seeder;

class SelectionPeriodSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('role', 'admin')->firstOrFail();
        $assessor = User::where('role', 'assessor')->first();

        $period = SelectionPeriod::updateOrCreate(
            ['name' => 'Simulasi Beasiswa Semester Ganjil', 'academic_year' => '2026/2027'],
            [
                'method' => 'SAW',
                'quota' => 2,
                'status' => 'assessment',
                'revision' => 0,
                'created_by' => $admin->id,
            ]
        );

        if ($assessor) {
            $period->assessors()->syncWithoutDetaching([$assessor->id]);
        }

        $criteria = [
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

        foreach ($criteria as $item) {
            Criterion::updateOrCreate(
                ['selection_period_id' => $period->id, 'code' => $item['code']],
                $item
            );
        }
    }
}

