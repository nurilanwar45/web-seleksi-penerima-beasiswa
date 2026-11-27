<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Assessment;
use App\Models\Criterion;
use App\Models\SelectionPeriod;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AssessmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_batch_assessment_validation_atomicity_and_revision_conflict(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin.assess@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $assessor = User::create([
            'name' => 'Penilai',
            'email' => 'penilai.assess@test.local',
            'password' => Hash::make('password123'),
            'role' => 'assessor',
        ]);

        $period = SelectionPeriod::create([
            'name' => 'Periode Nilai',
            'academic_year' => '2026/2027',
            'status' => 'assessment',
            'quota' => 1,
            'revision' => 0,
            'created_by' => $admin->id,
        ]);
        $period->assessors()->attach($assessor->id);

        $otherPeriod = SelectionPeriod::create([
            'name' => 'Periode Lain',
            'academic_year' => '2026/2027',
            'status' => 'assessment',
            'quota' => 1,
            'created_by' => $admin->id,
        ]);

        $cIpk = Criterion::create([
            'selection_period_id' => $period->id,
            'code' => 'C1',
            'name' => 'IPK',
            'type' => 'benefit',
            'weight_percent' => 50,
            'min_value' => 0,
            'max_value' => 4,
            'integer_only' => false,
            'sort_order' => 1,
        ]);

        $cOrg = Criterion::create([
            'selection_period_id' => $period->id,
            'code' => 'C3',
            'name' => 'Keaktifan',
            'type' => 'benefit',
            'weight_percent' => 50,
            'min_value' => 1,
            'max_value' => 5,
            'integer_only' => true,
            'sort_order' => 2,
        ]);

        $otherCrit = Criterion::create([
            'selection_period_id' => $otherPeriod->id,
            'code' => 'C1',
            'name' => 'IPK Lain',
            'type' => 'benefit',
            'weight_percent' => 100,
            'sort_order' => 1,
        ]);

        $student = Student::create([
            'nim' => 'SIM-101',
            'name' => 'Mahasiswa Uji',
            'study_program' => 'Informatika',
        ]);

        $app = Application::create([
            'selection_period_id' => $period->id,
            'student_id' => $student->id,
        ]);

        $this->actingAs($assessor);

        // Cross-period criterion rejected
        $this->putJson("/api/v1/selection-periods/{$period->id}/assessments", [
            'revision' => 0,
            'assessments' => [
                ['application_id' => $app->id, 'criterion_id' => $otherCrit->id, 'value' => 3],
            ],
        ])->assertStatus(422);

        // Atomic validation failure: valid IPK + invalid non-integer Org => neither saved
        $this->putJson("/api/v1/selection-periods/{$period->id}/assessments", [
            'revision' => 0,
            'assessments' => [
                ['application_id' => $app->id, 'criterion_id' => $cIpk->id, 'value' => 3.5],
                ['application_id' => $app->id, 'criterion_id' => $cOrg->id, 'value' => 3.5],
            ],
        ])->assertStatus(422);

        $this->assertDatabaseCount('assessments', 0);

        // Valid save with 0 for IPK (null != 0)
        $this->putJson("/api/v1/selection-periods/{$period->id}/assessments", [
            'revision' => 0,
            'assessments' => [
                ['application_id' => $app->id, 'criterion_id' => $cIpk->id, 'value' => 0],
                ['application_id' => $app->id, 'criterion_id' => $cOrg->id, 'value' => 4],
            ],
        ])->assertOk()->assertJsonPath('revision', 1);

        $savedIpk = Assessment::where('application_id', $app->id)->where('criterion_id', $cIpk->id)->first();
        $this->assertNotNull($savedIpk->value);
        $this->assertEquals(0.0, (float) $savedIpk->value);

        // Stale revision conflict (sending 0 when current is 1)
        $this->putJson("/api/v1/selection-periods/{$period->id}/assessments", [
            'revision' => 0,
            'assessments' => [
                ['application_id' => $app->id, 'criterion_id' => $cIpk->id, 'value' => 3.8],
            ],
        ])->assertStatus(409);
    }
}

