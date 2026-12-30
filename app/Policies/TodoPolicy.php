<?php

namespace App\Policies;

use App\Models\Todo;
use App\Models\User;

/**
 * Die To-Dos gehören allen gemeinsam: Jeder darf sie anlegen, bearbeiten und abhaken.
 */
class TodoPolicy
{
    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Todo $todo): bool
    {
        return $user->isAdmin();
    }
}
