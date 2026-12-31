<?php

namespace App\Policies;

use App\Models\LogbookComment;
use App\Models\User;

class LogbookCommentPolicy
{
    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, LogbookComment $comment): bool
    {
        return $user->isAdmin() || $user->id === $comment->user_id;
    }
}
