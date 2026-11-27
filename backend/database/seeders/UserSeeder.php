<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Akun contoh HANYA untuk keperluan development dan testing.
     * Jangan gunakan kredensial ini pada lingkungan produksi.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@beasiswa.test'],
            [
                'name' => 'Admin Kelompok 1',
                'password' => Hash::make('password'),
                'role' => 'admin',
            ]
        );

        User::updateOrCreate(
            ['email' => 'penilai@beasiswa.test'],
            [
                'name' => 'Penilai Simulasi',
                'password' => Hash::make('password'),
                'role' => 'assessor',
            ]
        );
    }
}

