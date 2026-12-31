<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('reset password link screen can be rendered', function () {
    $response = $this->get('/forgot-password');

    $response->assertStatus(200);
});

test('reset password link can be requested', function () {
    Notification::fake();

    $user = User::factory()->create();

    $this->post('/forgot-password', ['email' => $user->email]);

    Notification::assertSentTo($user, ResetPassword::class);
});

test('reset password screen can be rendered', function () {
    Notification::fake();

    $user = User::factory()->create();

    $this->post('/forgot-password', ['email' => $user->email]);

    Notification::assertSentTo($user, ResetPassword::class, function ($notification) {
        $response = $this->get('/reset-password/'.$notification->token);

        $response->assertStatus(200);

        return true;
    });
});

test('password can be reset with valid token', function () {
    Notification::fake();

    $user = User::factory()->create();

    $this->post('/forgot-password', ['email' => $user->email]);

    Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
        $response = $this->post('/reset-password', [
            'token' => $notification->token,
            'email' => $user->email,
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('login'));

        return true;
    });
});

it('nennt im Link keine E-Mail-Adresse, denn daran erkennen Spamfilter Phishing', function () {
    Notification::fake();
    $user = User::factory()->create(['email' => 'berta@example.com']);

    $this->post('/forgot-password', ['email' => 'berta@example.com']);

    Notification::assertSentTo($user, function (ResetPassword $notification) use ($user): bool {
        $link = $notification->toMail($user)->actionUrl;

        expect(urldecode($link))->not->toContain('berta');
        $this->get($link)->assertInertia(fn (Assert $page) => $page->component('auth/reset-password')->where('email', 'berta@example.com'));

        return true;
    });
});

it('verrät die E-Mail-Adresse nur mit einem Link, der noch gilt', function (Closure $invalidate) {
    $user = User::factory()->create();
    $token = $invalidate($user, Password::createToken($user));

    $this->get(route('password.reset', ['token' => $token, 'user' => $user->id]))
        ->assertInertia(fn (Assert $page) => $page->component('auth/reset-password')->where('email', null));
})->with([
    'falscher Schlüssel' => [fn (User $user, string $token): string => 'falsch'],
    'Schlüssel eines anderen Benutzers' => [fn (User $user, string $token): string => Password::createToken(User::factory()->create())],
    'abgelaufen' => [function (User $user, string $token): string {
        test()->travel(61)->minutes();

        return $token;
    }],
    'schon benutzt' => [function (User $user, string $token): string {
        test()->post('/reset-password', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'neues-passwort',
            'password_confirmation' => 'neues-passwort',
        ])->assertSessionHasNoErrors();

        return $token;
    }],
]);
