<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Lets users who have been taken over from the old app choose their password with a personal link.
 */
class FirstLoginController extends Controller
{
    /**
     * Show the page on which the password is chosen.
     */
    public function create(Request $request, string $token): Response
    {
        return Inertia::render('auth/first-login', [
            'token' => $token,
            'user' => $this->findUser($request->query('email'), $token)?->only(['name', 'email']),
        ]);
    }

    /**
     * Save the chosen password and log the user in.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'token' => 'required|string',
            'email' => 'required|string|email',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = $this->findUser($request->email, $request->token);

        if (! $user) {
            throw ValidationException::withMessages([
                'password' => 'Dieser Zugangslink gilt nicht mehr. Bitte fragen Sie den Administrator nach einem neuen.',
            ]);
        }

        $user->update(['password' => Hash::make($request->password)]);
        Password::broker('first_login')->deleteToken($user);

        Auth::login($user);
        $request->session()->regenerate();

        return to_route('dashboard')->with('success', 'Ihr Passwort ist gespeichert. Sie sind jetzt angemeldet.');
    }

    /**
     * Find the user the link was made for. It is void as soon as there is a password.
     */
    private function findUser(mixed $email, string $token): ?User
    {
        $user = User::whereNull('password')->firstWhere('email', $email);

        return $user && Password::broker('first_login')->tokenExists($user, $token) ? $user : null;
    }
}
