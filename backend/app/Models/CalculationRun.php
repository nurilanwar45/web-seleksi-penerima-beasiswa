<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CalculationRun extends Model
{
    use HasFactory;

    protected $fillable = [
        'selection_period_id',
        'period_revision',
        'method',
        'quota_snapshot',
        'input_snapshot',
        'configuration_snapshot',
        'calculation_details',
        'algorithm_version',
        'calculated_by',
        'calculated_at',
    ];

    protected function casts(): array
    {
        return [
            'input_snapshot' => 'object',
            'configuration_snapshot' => 'object',
            'calculation_details' => 'object',
            'calculated_at' => 'datetime',
            'quota_snapshot' => 'integer',
            'period_revision' => 'integer',
        ];
    }

    public function period()
    {
        return $this->belongsTo(SelectionPeriod::class, 'selection_period_id');
    }

    public function results()
    {
        return $this->hasMany(CalculationResult::class)->orderBy('rank');
    }

    public function calculatedBy()
    {
        return $this->belongsTo(User::class, 'calculated_by');
    }
}
