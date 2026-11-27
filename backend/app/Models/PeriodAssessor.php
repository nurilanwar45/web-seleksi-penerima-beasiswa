<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class PeriodAssessor extends Pivot
{
    protected $table = 'period_assessors';

    public $incrementing = true;

    protected $fillable = [
        'selection_period_id',
        'user_id',
    ];

    public function period()
    {
        return $this->belongsTo(SelectionPeriod::class, 'selection_period_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
