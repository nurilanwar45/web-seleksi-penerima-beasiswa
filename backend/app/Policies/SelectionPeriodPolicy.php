<?php

namespace App\Policies;

use App\Models\SelectionPeriod;
use App\Models\User;

class SelectionPeriodPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, SelectionPeriod $period): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        // Assessor can only view assigned periods
        return $period->assessors()->where('user_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, SelectionPeriod $period): bool
    {
        return $user->isAdmin();
    }

    public function delete(User $user, SelectionPeriod $period): bool
    {
        return $user->isAdmin();
    }

    public function manage(User $user, SelectionPeriod $period): bool
    {
        return $user->isAdmin();
    }

    public function calculate(User $user, SelectionPeriod $period): bool
    {
        return $user->isAdmin();
    }

    public function finalize(User $user, SelectionPeriod $period): bool
    {
        return $user->isAdmin();
    }
}
