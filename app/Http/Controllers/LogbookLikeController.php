<?php

namespace App\Http\Controllers;

use App\Http\Resources\LogbookEntryResource;
use App\Models\LogbookEntry;
use Illuminate\Http\Request;

class LogbookLikeController extends Controller
{
    /**
     * Give the entry a heart.
     */
    public function store(Request $request, LogbookEntry $entry): LogbookEntryResource
    {
        $entry->likes()->createOrFirst(['user_id' => $request->user()->id]);

        return new LogbookEntryResource($entry->fresh());
    }

    /**
     * Take the heart back.
     */
    public function destroy(Request $request, LogbookEntry $entry): LogbookEntryResource
    {
        $entry->likes()->whereBelongsTo($request->user())->delete();

        return new LogbookEntryResource($entry->fresh());
    }
}
