<?php

namespace Database\Seeders;

use App\Models\Student;
use Illuminate\Database\Seeder;

class StudentSeeder extends Seeder
{
    public function run(): void
    {
        $students = [
            ['nim' => 'SIM-001', 'name' => 'Alya Putri', 'study_program' => 'Informatika'],
            ['nim' => 'SIM-002', 'name' => 'Bagas Pratama', 'study_program' => 'Manajemen'],
            ['nim' => 'SIM-003', 'name' => 'Citra Maharani', 'study_program' => 'Akuntansi'],
            ['nim' => 'SIM-004', 'name' => 'Dimas Saputra', 'study_program' => 'Informatika'],
            ['nim' => 'SIM-005', 'name' => 'Nadia Safitri', 'study_program' => 'Pendidikan'],
            ['nim' => 'SIM-006', 'name' => 'Raka Aditya', 'study_program' => 'Teknik Elektro'],
        ];

        foreach ($students as $student) {
            Student::updateOrCreate(
                ['nim' => $student['nim']],
                $student
            );
        }
    }
}

