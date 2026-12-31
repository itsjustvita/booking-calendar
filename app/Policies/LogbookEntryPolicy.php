<?php

namespace App\Policies;

use App\Models\LogbookEntry;
use App\Models\User;

class LogbookEntryPolicy
{
    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, LogbookEntry $entry): bool
    {
        return $user->isAdmin() || $user->id === $entry->user_id;
    }
}
