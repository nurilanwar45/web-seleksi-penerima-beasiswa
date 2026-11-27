<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isAssessor(): bool
    {
        return $this->role === 'assessor';
    }

    public function createdPeriods()
    {
        return $this->hasMany(SelectionPeriod::class, 'created_by');
    }

    public function assignedPeriods()
    {
        return $this->belongsToMany(SelectionPeriod::class, 'period_assessors')
            ->withTimestamps();
    }

    public function assessments()
    {
        return $this->hasMany(Assessment::class, 'updated_by');
    }

    public function auditLogs()
    {
        return $this->hasMany(AuditLog::class, 'actor_id');
    }
}
