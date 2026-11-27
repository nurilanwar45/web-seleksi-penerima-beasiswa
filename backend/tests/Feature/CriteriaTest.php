<?php

namespace Tests\Feature;

use App\Models\SelectionPeriod;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CriteriaTest extends TestCase
{
    use RefreshDatabase;

    public function test_criteria_batch_update_requires_100_percent_and_increments_revision(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin.crit@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $this->actingAs($admin);

        $res = $this->postJson('/api/v1/selection-periods', [
            'name' => 'Periode Kriteria',
            'academic_year' => '2026/2027',
        ]);
        $periodId = $res->json('data.id');
        $criteria = $res->json('data.criteria');

        // Invalid sum (90%)
        $badPayload = array_map(fn ($c, $i) => [
            'id' => $c['id'],
            'code' => $c['code'],
            'name' => $c['name'],
            'type' => $c['type'],
            'weight_percent' => $i === 0 ? 20 : $c['weight_percent'],
        ], $criteria, array_keys($criteria));

        $this->putJson("/api/v1/selection-periods/{$periodId}/criteria", [
            'criteria' => $badPayload,
        ])->assertStatus(422);

        // Valid sum (100%)
        $goodPayload = array_map(fn ($c, $i) => [
            'id' => $c['id'],
            'code' => $c['code'],
            'name' => $c['name'],
            'type' => $c['type'],
            'weight_percent' => $i === 0 ? 25 : ($i === 1 ? 25 : $c['weight_percent']),
        ], $criteria, array_keys($criteria));

        $this->putJson("/api/v1/selection-periods/{$periodId}/criteria", [
            'criteria' => $goodPayload,
        ])->assertOk()->assertJsonPath('period_revision', 1);
    }
}

