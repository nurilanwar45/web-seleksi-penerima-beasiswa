<?php

namespace Tests\Feature;

use App\Models\SelectionPeriod;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SelectionPeriodTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::create([
            'name' => 'Admin',
            'email' => 'admin.period@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);
    }

    public function test_create_period_with_defaults_and_copy_from_previous(): void
    {
        $this->actingAs($this->admin);

        $res1 = $this->postJson('/api/v1/selection-periods', [
            'name' => 'Periode 1',
            'academic_year' => '2025/2026',
            'method' => 'SAW',
            'quota' => 3,
        ]);
        $res1->assertStatus(201)->assertJsonCount(6, 'data.criteria');

        $period1Id = $res1->json('data.id');

        $res2 = $this->postJson('/api/v1/selection-periods', [
            'name' => 'Periode 2',
            'academic_year' => '2026/2027',
            'copy_from_period_id' => $period1Id,
        ]);
        $res2->assertStatus(201)
            ->assertJsonPath('data.method', 'SAW')
            ->assertJsonPath('data.quota', 3)
            ->assertJsonCount(6, 'data.criteria');
    }

    public function test_status_transitions_and_finalized_cannot_reopen(): void
    {
        $this->actingAs($this->admin);

        $period = SelectionPeriod::create([
            'name' => 'Periode Status',
            'academic_year' => '2026/2027',
            'status' => 'draft',
            'quota' => 1,
            'created_by' => $this->admin->id,
        ]);

        $this->postJson("/api/v1/selection-periods/{$period->id}/transition", [
            'status' => 'assessment',
        ])->assertOk()->assertJsonPath('data.status', 'assessment');

        $period->update(['status' => 'finalized']);

        $this->postJson("/api/v1/selection-periods/{$period->id}/transition", [
            'status' => 'draft',
        ])->assertStatus(409);
    }
}

