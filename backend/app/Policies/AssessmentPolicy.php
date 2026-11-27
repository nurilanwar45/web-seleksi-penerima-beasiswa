<?php

namespace App\Policies;

use App\Models\Assessment;
use App\Models\SelectionPeriod;
use App\Models\User;

class AssessmentPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function update(User $user, SelectionPeriod $period): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        // Assessor can edit if assigned to period and period is in assessment status
        if ($user->isAssessor() && $period->isAssessment()) {
            return $period->assessors()->where('user_id', $user->id)->exists();
        }

        return false;
    }
}
