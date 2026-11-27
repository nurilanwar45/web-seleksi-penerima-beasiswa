<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SelectionPeriod extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'academic_year',
        'method',
        'quota',
        'status',
        'revision',
        'created_by',
        'finalized_by',
        'finalized_at',
    ];

    protected function casts(): array
    {
        return [
            'finalized_at' => 'datetime',
            'quota' => 'integer',
            'revision' => 'integer',
        ];
    }

    // Status helpers
    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isAssessment(): bool
    {
        return $this->status === 'assessment';
    }

    public function isFinalized(): bool
    {
        return $this->status === 'finalized';
    }

    // Relationships
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function finalizer()
    {
        return $this->belongsTo(User::class, 'finalized_by');
    }

    public function criteria()
    {
        return $this->hasMany(Criterion::class, 'selection_period_id')->orderBy('sort_order');
    }

    public function applications()
    {
        return $this->hasMany(Application::class, 'selection_period_id');
    }

    public function assessors()
    {
        return $this->belongsToMany(User::class, 'period_assessors')
            ->withTimestamps();
    }

    public function calculationRuns()
    {
        return $this->hasMany(CalculationRun::class, 'selection_period_id');
    }

    public function latestCalculationRun()
    {
        return $this->hasOne(CalculationRun::class, 'selection_period_id')->latestOfMany();
    }

    public function auditLogs()
    {
        return $this->hasMany(AuditLog::class, 'selection_period_id');
    }
}
