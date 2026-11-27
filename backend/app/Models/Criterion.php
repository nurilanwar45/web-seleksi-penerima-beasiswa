<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Criterion extends Model
{
    use HasFactory;

    protected $table = 'criteria';

    protected $fillable = [
        'selection_period_id',
        'code',
        'name',
        'type',
        'weight_percent',
        'unit',
        'min_value',
        'max_value',
        'integer_only',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'weight_percent' => 'decimal:4',
            'min_value' => 'decimal:4',
            'max_value' => 'decimal:4',
            'integer_only' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function period()
    {
        return $this->belongsTo(SelectionPeriod::class, 'selection_period_id');
    }

    public function assessments()
    {
        return $this->hasMany(Assessment::class, 'criterion_id');
    }
}
