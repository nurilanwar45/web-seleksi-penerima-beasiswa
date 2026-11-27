<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Application extends Model
{
    use HasFactory;

    protected $fillable = [
        'selection_period_id',
        'student_id',
    ];

    public function period()
    {
        return $this->belongsTo(SelectionPeriod::class, 'selection_period_id');
    }

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function assessments()
    {
        return $this->hasMany(Assessment::class);
    }
}
