<?php

namespace App\Http\Controllers;

use App\Models\LogbookPhoto;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LogbookPhotoController extends Controller
{
    /**
     * Send a photo. It never changes, so the browser may keep it.
     */
    public function show(LogbookPhoto $photo, string $size): StreamedResponse
    {
        return Storage::disk('local')->response($photo->path($size), headers: [
            'Cache-Control' => 'private, max-age=31536000, immutable',
        ]);
    }
}
