<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class LockBookings
{
    /**
     * Handle one booking change at a time, so that checking for free days and saving cannot interleave.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        try {
            return Cache::withoutOverlapping('bookings', fn (): Response => $next($request), lockFor: 10, waitFor: 5);
        } catch (LockTimeoutException) {
            return back()->withInput()->withErrors([
                'start_datum' => 'Gerade wird eine andere Buchung gespeichert. Bitte versuchen Sie es noch einmal.',
            ]);
        }
    }
}
