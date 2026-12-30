<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\Booking;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return to_route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        if ($user->isLastActiveAdmin()) {
            throw ValidationException::withMessages([
                'password' => 'Der letzte aktive Administrator kann nicht gelöscht werden.',
            ]);
        }

        // Bestätigte und laufende Aufenthalte sagen nur Administratoren ab, auch nicht auf dem Umweg über das Konto.
        $holdsProtectedStay = $user->bookings()
            ->whereDate('end_datum', '>=', today())
            ->get()
            ->contains(fn (Booking $booking): bool => $user->cannot('delete', $booking));

        if ($holdsProtectedStay) {
            throw ValidationException::withMessages([
                'password' => 'Sie haben noch einen bestätigten oder laufenden Aufenthalt. Bitte wenden Sie sich an einen Administrator.',
            ]);
        }

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
