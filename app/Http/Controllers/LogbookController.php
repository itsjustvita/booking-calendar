<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLogbookEntryRequest;
use App\Http\Resources\LogbookEntryResource;
use App\Models\LogbookEntry;
use App\Models\LogbookPhoto;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class LogbookController extends Controller
{
    /**
     * Display the entries, the newest first.
     */
    public function index(): Response
    {
        return Inertia::render('logbook/index', [
            'entries' => Inertia::scroll(fn () => LogbookEntryResource::collection(LogbookEntry::latest('id')->cursorPaginate(12))),
        ]);
    }

    /**
     * Share photos with a text.
     */
    public function store(StoreLogbookEntryRequest $request): RedirectResponse
    {
        // Das Verkleinern dauert am längsten. So lange soll niemand anders auf die Datenbank warten müssen.
        $photos = array_map(fn (UploadedFile $file): LogbookPhoto => LogbookPhoto::fromJpeg($file->getRealPath()), $request->file('photos'));

        DB::transaction(function () use ($request, $photos): void {
            $entry = $request->user()->logbookEntries()->createOrFirst(['checksum' => $request->checksum()], $request->safe()->only('text'));

            // Geht unterwegs nur die Antwort verloren, schickt das Handy denselben Eintrag noch einmal.
            if ($entry->wasRecentlyCreated) {
                $entry->photos()->saveMany($photos);
            }
        });

        return redirect()->route('logbook.index')
            ->with('success', 'Ihr Eintrag steht jetzt auf Hüttagram.');
    }

    /**
     * Remove the entry with everything that belongs to it.
     */
    public function destroy(LogbookEntry $entry): HttpResponse
    {
        $this->authorize('delete', $entry);

        $entry->delete();

        return response()->noContent();
    }
}
