<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CalculationResult extends Model
{
    use HasFactory;

    protected $fillable = [
        'calculation_run_id',
        'application_id',
        'student_identity_snapshot',
        'score',
        'rank',
        'recommendation_status',
    ];

    protected function casts(): array
    {
        return [
            'student_identity_snapshot' => 'array',
            'score' => 'decimal:10',
            'rank' => 'integer',
        ];
    }

    public function calculationRun()
    {
        return $this->belongsTo(CalculationRun::class);
    }

    public function application()
    {
        return $this->belongsTo(Application::class);
    }
}
