<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateAdminCommand extends Command
{
    protected $signature = 'app:create-admin
                            {--name= : Nama lengkap admin}
                            {--email= : Alamat email admin}
                            {--password= : Kata sandi admin (minimal 8 karakter)}';

    protected $description = 'Membuat akun admin awal untuk Beasiswa — Ruang Seleksi';

    public function handle(): int
    {
        $name = $this->option('name') ?: $this->ask('Nama lengkap admin');
        $email = $this->option('email') ?: $this->ask('Email admin');
        $password = $this->option('password');

        if (!$password) {
            $password = $this->secret('Kata sandi admin (minimal 8 karakter)');
            $confirm = $this->secret('Konfirmasi kata sandi');

            if ($password !== $confirm) {
                $this->error('Konfirmasi kata sandi tidak cocok.');
                return self::FAILURE;
            }
        }

        $validator = Validator::make([
            'name' => trim((string) $name),
            'email' => strtolower(trim((string) $email)),
            'password' => $password,
        ], [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }
            return self::FAILURE;
        }

        $user = User::create([
            'name' => trim((string) $name),
            'email' => strtolower(trim((string) $email)),
            'password' => Hash::make($password),
            'role' => 'admin',
        ]);

        $this->info("Akun admin berhasil dibuat: {$user->email} (ID: {$user->id}).");

        return self::SUCCESS;
    }
}

