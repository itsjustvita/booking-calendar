<?php

namespace App\Http\Resources;

use App\Models\LogbookComment;
use App\Models\LogbookEntry;
use App\Models\LogbookLike;
use App\Models\LogbookPhoto;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin LogbookEntry
 */
class LogbookEntryResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'text' => $this->text,
            'created_at' => $this->created_at,
            'user' => $this->user->only(['id', 'name']),
            'photos' => $this->photos->map(fn (LogbookPhoto $photo): array => $photo->only(['id', 'width', 'height'])),
            'likes' => $this->likes->map(fn (LogbookLike $like): array => $like->user->only(['id', 'name'])),
            'comments' => $this->comments->map(fn (LogbookComment $comment): array => [
                'id' => $comment->id,
                'kommentar' => $comment->kommentar,
                'created_at' => $comment->created_at,
                'user' => $comment->user->only(['id', 'name']),
                'can_delete' => $request->user()->can('delete', $comment),
            ]),
            'can_delete' => $request->user()->can('delete', $this->resource),
        ];
    }
}
