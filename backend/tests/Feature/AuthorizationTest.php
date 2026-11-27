<?php

namespace Tests\Feature;

use App\Models\SelectionPeriod;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_assessor_cannot_access_admin_endpoints(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $assessor = User::create([
            'name' => 'Penilai',
            'email' => 'penilai@test.local',
            'password' => Hash::make('password123'),
            'role' => 'assessor',
        ]);

        $period = SelectionPeriod::create([
            'name' => 'Periode Test',
            'academic_year' => '2026/2027',
            'status' => 'assessment',
            'quota' => 2,
            'created_by' => $admin->id,
        ]);

        $this->actingAs($assessor);

        $this->getJson('/api/v1/users')->assertStatus(403);
        $this->postJson('/api/v1/students', [
            'name' => 'Budi',
            'nim' => '12345',
            'study_program' => 'TI',
        ])->assertStatus(403);

        $this->postJson('/api/v1/selection-periods', [
            'name' => 'Baru',
            'academic_year' => '2026/2027',
        ])->assertStatus(403);

        $this->postJson("/api/v1/selection-periods/{$period->id}/calculate")->assertStatus(403);
    }

    public function test_unassigned_assessor_cannot_view_or_edit_period(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin2@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $unassigned = User::create([
            'name' => 'Penilai Lain',
            'email' => 'other@test.local',
            'password' => Hash::make('password123'),
            'role' => 'assessor',
        ]);

        $period = SelectionPeriod::create([
            'name' => 'Periode Tertutup',
            'academic_year' => '2026/2027',
            'status' => 'assessment',
            'quota' => 2,
            'created_by' => $admin->id,
        ]);

        $this->actingAs($unassigned);

        $this->getJson("/api/v1/selection-periods/{$period->id}")->assertStatus(403);
        $this->getJson("/api/v1/selection-periods/{$period->id}/assessments")->assertStatus(403);
        $this->putJson("/api/v1/selection-periods/{$period->id}/assessments", [
            'revision' => 0,
            'assessments' => [['application_id' => 1, 'criterion_id' => 1, 'value' => 3]],
        ])->assertStatus(403);
    }
}

