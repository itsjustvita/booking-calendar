<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLogbookCommentRequest;
use App\Http\Resources\LogbookEntryResource;
use App\Models\LogbookComment;
use App\Models\LogbookEntry;

class LogbookCommentController extends Controller
{
    /**
     * Store a newly created comment.
     */
    public function store(StoreLogbookCommentRequest $request, LogbookEntry $entry): LogbookEntryResource
    {
        $entry->comments()->create([
            'user_id' => $request->user()->id,
            'kommentar' => $request->kommentar,
        ]);

        return new LogbookEntryResource($entry->fresh());
    }

    /**
     * Remove the specified comment.
     */
    public function destroy(LogbookComment $logbookComment): LogbookEntryResource
    {
        $this->authorize('delete', $logbookComment);

        $logbookComment->delete();

        return new LogbookEntryResource($logbookComment->entry);
    }
}
