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

class CalculationAndFinalizationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private SelectionPeriod $period;
    private Criterion $cIpk;
    private Criterion $cIncome;
    private Application $app1;
    private Application $app2;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::create([
            'name' => 'Admin',
            'email' => 'admin.calc@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $this->period = SelectionPeriod::create([
            'name' => 'Periode Kalkulasi',
            'academic_year' => '2026/2027',
            'method' => null,
            'quota' => 1,
            'status' => 'assessment',
            'revision' => 0,
            'created_by' => $this->admin->id,
        ]);

        $this->cIpk = Criterion::create([
            'selection_period_id' => $this->period->id,
            'code' => 'C1',
            'name' => 'IPK',
            'type' => 'benefit',
            'weight_percent' => 60,
            'min_value' => 0,
            'max_value' => 4,
            'sort_order' => 1,
        ]);

        $this->cIncome = Criterion::create([
            'selection_period_id' => $this->period->id,
            'code' => 'C2',
            'name' => 'Penghasilan orang tua',
            'type' => 'cost',
            'weight_percent' => 40,
            'min_value' => 0,
            'sort_order' => 2,
        ]);

        $s1 = Student::create(['nim' => 'S01', 'name' => 'Alya', 'study_program' => 'IF']);
        $s2 = Student::create(['nim' => 'S02', 'name' => 'Bagas', 'study_program' => 'MN']);

        $this->app1 = Application::create(['selection_period_id' => $this->period->id, 'student_id' => $s1->id]);
        $this->app2 = Application::create(['selection_period_id' => $this->period->id, 'student_id' => $s2->id]);
    }

    public function test_calculation_blocked_when_method_missing_or_incomplete_or_zero_income(): void
    {
        $this->actingAs($this->admin);

        // No method + incomplete assessments
        $this->postJson("/api/v1/selection-periods/{$this->period->id}/calculate")
            ->assertStatus(422);

        $this->period->update(['method' => 'SAW']);

        // Still incomplete
        Assessment::create(['application_id' => $this->app1->id, 'criterion_id' => $this->cIpk->id, 'value' => 3.8, 'updated_by' => $this->admin->id]);
        $this->postJson("/api/v1/selection-periods/{$this->period->id}/calculate")
            ->assertStatus(422);

        // Complete, but zero income on cost criterion
        Assessment::create(['application_id' => $this->app1->id, 'criterion_id' => $this->cIncome->id, 'value' => 0, 'updated_by' => $this->admin->id]);
        Assessment::create(['application_id' => $this->app2->id, 'criterion_id' => $this->cIpk->id, 'value' => 3.5, 'updated_by' => $this->admin->id]);
        Assessment::create(['application_id' => $this->app2->id, 'criterion_id' => $this->cIncome->id, 'value' => 2000000, 'updated_by' => $this->admin->id]);

        $res = $this->postJson("/api/v1/selection-periods/{$this->period->id}/calculate");
        $res->assertStatus(422);
        $this->assertStringContainsString('Alya', $res->json('message'));
    }

    public function test_full_calculate_stale_finalize_and_snapshot_immutability_flow(): void
    {
        $this->actingAs($this->admin);

        $this->period->update(['method' => 'SAW']);

        Assessment::create(['application_id' => $this->app1->id, 'criterion_id' => $this->cIpk->id, 'value' => 4.0, 'updated_by' => $this->admin->id]);
        Assessment::create(['application_id' => $this->app1->id, 'criterion_id' => $this->cIncome->id, 'value' => 2000000, 'updated_by' => $this->admin->id]);
        Assessment::create(['application_id' => $this->app2->id, 'criterion_id' => $this->cIpk->id, 'value' => 2.0, 'updated_by' => $this->admin->id]);
        Assessment::create(['application_id' => $this->app2->id, 'criterion_id' => $this->cIncome->id, 'value' => 4000000, 'updated_by' => $this->admin->id]);

        // Calculate SAW
        $calcRes = $this->postJson("/api/v1/selection-periods/{$this->period->id}/calculate");
        $calcRes->assertOk();
        $runId = $calcRes->json('data.id');

        $this->getJson("/api/v1/selection-periods/{$this->period->id}/results")
            ->assertOk()
            ->assertJsonPath('result_status', 'current')
            ->assertJsonPath('is_stale', false)
            ->assertJsonPath("calculation_run.configuration_snapshot.criteria.{$this->cIpk->id}.code", 'C1')
            ->assertJsonPath("calculation_run.calculation_details.normalized_matrix.{$this->app1->id}.{$this->cIpk->id}", 1)
            ->assertJsonPath("calculation_run.calculation_details.scores.{$this->app1->id}", 1);

        // Mutate assessment -> results become stale
        $this->putJson("/api/v1/selection-periods/{$this->period->id}/assessments", [
            'revision' => 0,
            'assessments' => [
                ['application_id' => $this->app2->id, 'criterion_id' => $this->cIpk->id, 'value' => 3.0],
            ],
        ])->assertOk();

        $this->getJson("/api/v1/selection-periods/{$this->period->id}/results")
            ->assertOk()
            ->assertJsonPath('result_status', 'stale')
            ->assertJsonPath('is_stale', true);

        // Reject finalizing stale run
        $this->postJson("/api/v1/selection-periods/{$this->period->id}/finalize", [
            'calculation_run_id' => $runId,
        ])->assertStatus(409);

        // Recalculate with TOPSIS
        $this->patchJson("/api/v1/selection-periods/{$this->period->id}", [
            'method' => 'TOPSIS',
        ])->assertOk();

        $newCalcRes = $this->postJson("/api/v1/selection-periods/{$this->period->id}/calculate");
        $newCalcRes->assertOk();
        $newRunId = $newCalcRes->json('data.id');

        // Finalize with current run
        $this->postJson("/api/v1/selection-periods/{$this->period->id}/finalize", [
            'calculation_run_id' => $newRunId,
        ])->assertOk()->assertJsonPath('period.status', 'finalized');

        // Locked: cannot edit assessments or recalculate
        $this->putJson("/api/v1/selection-periods/{$this->period->id}/assessments", [
            'revision' => $this->period->fresh()->revision,
            'assessments' => [
                ['application_id' => $this->app2->id, 'criterion_id' => $this->cIpk->id, 'value' => 3.9],
            ],
        ])->assertStatus(409);

        $this->postJson("/api/v1/selection-periods/{$this->period->id}/calculate")
            ->assertStatus(409);

        // Snapshot immutability: updating student master name does not alter calculation result snapshot
        $student1 = $this->app1->student;
        $student1->update(['name' => 'Alya Berubah']);

        $resultsAfter = $this->getJson("/api/v1/selection-periods/{$this->period->id}/results");
        $resultsAfter->assertOk()
            ->assertJsonPath('result_status', 'finalized');

        $snapshots = collect($resultsAfter->json('calculation_run.results'))
            ->pluck('student_identity_snapshot.name')
            ->all();
        $this->assertContains('Alya', $snapshots);
        $this->assertNotContains('Alya Berubah', $snapshots);
    }
}

