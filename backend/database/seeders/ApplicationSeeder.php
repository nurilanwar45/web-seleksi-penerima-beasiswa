<?php

namespace Database\Seeders;

use App\Models\Application;
use App\Models\SelectionPeriod;
use App\Models\Student;
use Illuminate\Database\Seeder;

class ApplicationSeeder extends Seeder
{
    public function run(): void
    {
        $period = SelectionPeriod::firstOrFail();
        $students = Student::all();

        foreach ($students as $student) {
            Application::firstOrCreate([
                'selection_period_id' => $period->id,
                'student_id' => $student->id,
            ]);
        }
    }
}

