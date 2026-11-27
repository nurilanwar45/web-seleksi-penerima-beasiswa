<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\SelectionPeriod;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class StudentTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::create([
            'name' => 'Admin',
            'email' => 'admin.student@test.local',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);
    }

    public function test_admin_can_crud_students_and_reject_duplicate_nim(): void
    {
        $this->actingAs($this->admin);

        $create = $this->postJson('/api/v1/students', [
            'name' => '  Alya Putri  ',
            'nim' => ' SIM-001 ',
            'study_program' => ' Informatika ',
        ]);
        $create->assertStatus(201)
            ->assertJsonPath('data.nim', 'SIM-001')
            ->assertJsonPath('data.name', 'Alya Putri');

        $studentId = $create->json('data.id');

        // Duplicate NIM rejected
        $this->postJson('/api/v1/students', [
            'name' => 'Lainnya',
            'nim' => 'SIM-001',
            'study_program' => 'Sistem Informasi',
        ])->assertStatus(422);

        // Search works
        $this->getJson('/api/v1/students?search=Alya')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        // Update works
        $this->patchJson("/api/v1/students/{$studentId}", [
            'name' => 'Alya Putri Pratama',
            'nim' => 'SIM-001',
            'study_program' => 'Informatika',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Alya Putri Pratama');

        // Delete works when not registered in any period
        $this->deleteJson("/api/v1/students/{$studentId}")->assertOk();
    }

    public function test_cannot_delete_student_in_finalized_period(): void
    {
        $this->actingAs($this->admin);

        $student = Student::create([
            'nim' => 'SIM-999',
            'name' => 'Final Student',
            'study_program' => 'Akuntansi',
        ]);

        $period = SelectionPeriod::create([
            'name' => 'Finalized Period',
            'academic_year' => '2026/2027',
            'status' => 'finalized',
            'quota' => 1,
            'created_by' => $this->admin->id,
        ]);

        Application::create([
            'selection_period_id' => $period->id,
            'student_id' => $student->id,
        ]);

        $this->deleteJson("/api/v1/students/{$student->id}")
            ->assertStatus(409);
    }

    public function test_creating_student_auto_enrolls_for_assessment_and_can_be_deleted(): void
    {
        $this->actingAs($this->admin);

        $periodRes = $this->postJson('/api/v1/selection-periods', [
            'name' => 'Periode Auto Enroll',
            'academic_year' => '2026/2027',
            'method' => 'SAW',
            'quota' => 2,
        ]);
        $periodId = $periodRes->json('data.id');

        $studentRes = $this->postJson('/api/v1/students', [
            'name' => 'Budi Santoso',
            'nim' => 'SIM-777',
            'study_program' => 'Teknik Informatika',
        ]);
        $studentId = $studentRes->json('data.id');

        // Student appears immediately on assessments without manual enrollment
        $this->getJson("/api/v1/selection-periods/{$periodId}/assessments")
            ->assertOk()
            ->assertJsonPath('rows.0.student.id', $studentId);

        // Enrolling again returns 422 duplicate validation error, not 500
        $this->postJson("/api/v1/selection-periods/{$periodId}/applications", [
            'student_id' => $studentId,
        ])->assertStatus(422);

        // Deleting a student in a non-finalized period succeeds cleanly
        $this->deleteJson("/api/v1/students/{$studentId}")->assertOk();
    }
}

