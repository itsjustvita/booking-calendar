<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\FirstLoginLink;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

/**
 * Hands out the personal links with which users without a password choose one.
 */
class AccessLinkController extends Controller
{
    /**
     * Create a link and show it to the administrator.
     */
    public function store(User $user): RedirectResponse
    {
        if ($user->has_password) {
            return back()->with('error', "{$user->name} hat schon ein Passwort.");
        }

        Inertia::flash('accessLink', $user->createFirstLoginLink());

        return back();
    }

    /**
     * Send the given users their link by email, unless they already have a password or must not log in.
     */
    public function send(Request $request): RedirectResponse
    {
        $request->validate([
            'users' => 'required|array',
            'users.*' => 'integer',
        ]);

        if (config('mail.default') === 'log') {
            return back()->with('error', 'Der E-Mail-Versand ist auf diesem Server noch nicht eingerichtet.');
        }

        $users = User::active()->whereNull('password')->findMany($request->users);

        try {
            Notification::send($users, new FirstLoginLink);
        } catch (TransportExceptionInterface $exception) {
            report($exception);

            return back()->with('error', 'Der Mailserver hat die E-Mail nicht angenommen. Bitte prüfen Sie die Zugangsdaten.');
        }

        return back()->with('success', $users->count() === 1
            ? "Der Zugangslink ist an {$users->first()->name} unterwegs."
            : "{$users->count()} Zugangslinks sind unterwegs.");
    }
}
