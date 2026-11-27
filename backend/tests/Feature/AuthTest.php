<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_login_fetch_me_and_logout(): void
    {
        $user = User::create([
            'name' => 'Admin Uji',
            'email' => 'admin.uji@beasiswa.test',
            'password' => Hash::make('rahasia123'),
            'role' => 'admin',
        ]);

        $loginResponse = $this->postJson('/login', [
            'email' => 'admin.uji@beasiswa.test',
            'password' => 'rahasia123',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonMissing(['password']);

        $meResponse = $this->getJson('/api/v1/me');
        $meResponse->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.role', 'admin');

        $logoutResponse = $this->postJson('/logout');
        $logoutResponse->assertOk();
    }

    public function test_login_fails_with_invalid_credentials_and_rate_limits(): void
    {
        User::create([
            'name' => 'Admin Uji',
            'email' => 'limit@beasiswa.test',
            'password' => Hash::make('rahasia123'),
            'role' => 'admin',
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/login', [
                'email' => 'limit@beasiswa.test',
                'password' => 'salah',
            ])->assertStatus(422);
        }

        // 6th attempt should trigger rate limit validation error
        $response = $this->postJson('/login', [
            'email' => 'limit@beasiswa.test',
            'password' => 'rahasia123',
        ]);

        $response->assertStatus(422);
    }
}

