<?php

namespace App\Policies;

use App\Models\TodoComment;
use App\Models\User;

class TodoCommentPolicy
{
    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, TodoComment $comment): bool
    {
        return $user->id === $comment->user_id;
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, TodoComment $comment): bool
    {
        return $user->isAdmin() || $user->id === $comment->user_id;
    }
}
