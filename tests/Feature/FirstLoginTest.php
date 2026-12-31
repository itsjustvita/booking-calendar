<?php

use App\Models\User;
use App\Notifications\FirstLoginLink;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Erzeugt für einen Benutzer den Schlüssel, der im Zugangslink steht.
 */
function firstLoginToken(User $user): string
{
    return Password::broker('first_login')->createToken($user);
}

/**
 * @return array<string, string>
 */
function firstLoginData(User $user, string $token): array
{
    return [
        'token' => $token,
        'email' => $user->email,
        'password' => 'neues-passwort',
        'password_confirmation' => 'neues-passwort',
    ];
}

it('gibt Administratoren einen Zugangslink, mit dem der Benutzer sein Passwort festlegt', function () {
    $admin = User::factory()->admin()->create();
    $user = User::factory()->withoutPassword()->create(['name' => 'Berta', 'email' => 'berta@example.com']);

    $userList = $this->actingAs($admin)->from('/admin/users')->followingRedirects()->post("/admin/users/{$user->id}/access-link");
    $link = $userList->inertiaPage()['flash']['accessLink'];
    auth()->logout();

    $this->get($link)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('auth/first-login')
        ->where('user', ['name' => 'Berta', 'email' => 'berta@example.com']));
});

it('nennt im Zugangslink keine E-Mail-Adresse, denn daran erkennen Spamfilter Phishing', function () {
    $user = User::factory()->withoutPassword()->create(['email' => 'berta@example.com']);

    expect(urldecode($user->createFirstLoginLink()))->not->toContain('berta');
});

it('nimmt auch die ersten Links noch an, in denen die E-Mail-Adresse steht', function () {
    $user = User::factory()->withoutPassword()->create();

    $this->get(route('first-login', ['token' => firstLoginToken($user), 'email' => $user->email]))
        ->assertInertia(fn (Assert $page) => $page->where('user.email', $user->email));
});

it('gibt keinen Zugangslink aus, wenn der Benutzer schon ein Passwort hat', function () {
    $admin = User::factory()->admin()->create();
    $user = User::factory()->create();

    $this->actingAs($admin)->post("/admin/users/{$user->id}/access-link")
        ->assertInertiaFlashMissing('accessLink')
        ->assertSessionHas('error');

    $this->assertDatabaseEmpty('first_login_tokens');
});

it('gibt normalen Benutzern keinen Zugangslink', function () {
    $user = User::factory()->withoutPassword()->create();

    $this->actingAs(User::factory()->create())->post("/admin/users/{$user->id}/access-link")->assertForbidden();

    $this->assertDatabaseEmpty('first_login_tokens');
});

it('speichert das gewählte Passwort und meldet den Benutzer an', function () {
    $user = User::factory()->withoutPassword()->create();

    $this->post('/first-login', firstLoginData($user, firstLoginToken($user)))->assertRedirect('/dashboard');

    $this->assertAuthenticatedAs($user);
    expect(Hash::check('neues-passwort', $user->fresh()->password))->toBeTrue();
});

it('nimmt keinen Link an, der nicht mehr gilt', function (Closure $invalidate) {
    $user = User::factory()->withoutPassword()->create();
    $token = $invalidate($user, firstLoginToken($user));
    $password = $user->fresh()->password;

    $this->get(route('first-login', ['token' => $token, 'user' => $user->id]))
        ->assertInertia(fn (Assert $page) => $page->component('auth/first-login')->where('user', null));
    $this->post('/first-login', firstLoginData($user, $token))->assertSessionHasErrors('password');

    $this->assertGuest();
    expect($user->fresh()->password)->toBe($password);
})->with([
    'falscher Schlüssel' => [fn (User $user, string $token): string => 'falsch'],
    'Schlüssel eines anderen Benutzers' => [fn (User $user, string $token): string => firstLoginToken(User::factory()->withoutPassword()->create())],
    'abgelaufen' => [function (User $user, string $token): string {
        test()->travel(31)->days();

        return $token;
    }],
    'schon benutzt' => [function (User $user, string $token): string {
        test()->post('/first-login', firstLoginData($user, $token));
        auth()->logout();

        return $token;
    }],
    'Passwort inzwischen vom Administrator gesetzt' => [function (User $user, string $token): string {
        $user->update(['password' => 'vom-admin']);

        return $token;
    }],
]);

it('gilt mehrere Wochen', function () {
    $user = User::factory()->withoutPassword()->create();
    $token = firstLoginToken($user);

    $this->travel(29)->days();
    $this->post('/first-login', firstLoginData($user, $token));

    $this->assertAuthenticatedAs($user);
});

it('verlangt, dass das Passwort zweimal gleich eingegeben wird', function () {
    $user = User::factory()->withoutPassword()->create();

    $this->post('/first-login', [...firstLoginData($user, firstLoginToken($user)), 'password_confirmation' => 'anders'])
        ->assertSessionHasErrors('password');

    $this->assertGuest();
    expect($user->fresh()->password)->toBeNull();
});

it('lässt niemanden in ein Konto ohne Passwort', function (string $password) {
    $user = User::factory()->withoutPassword()->create();

    $this->post('/login', ['email' => $user->email, 'password' => $password])->assertSessionHasErrors();

    $this->assertGuest();
})->with(['ein beliebiges' => 'geraten', 'ein leeres' => '']);

it('schickt den Zugangslink per E-Mail', function () {
    Notification::fake();
    $admin = User::factory()->admin()->create();
    $user = User::factory()->withoutPassword()->create(['name' => 'Berta']);

    $this->actingAs($admin)->from('/admin/users')->post('/admin/access-links/send', ['users' => [$user->id]])
        ->assertRedirect('/admin/users')
        ->assertSessionHas('success', 'Der Zugangslink ist an Berta unterwegs.');
    auth()->logout();

    Notification::assertSentTo($user, function (FirstLoginLink $notification) use ($user): bool {
        $link = $notification->toMail($user)->actionUrl;

        $this->get($link)->assertInertia(fn (Assert $page) => $page->where('user.email', $user->email));

        return true;
    });
});

it('schickt mehreren auf einmal ihren Zugangslink, aber nur, wer ihn braucht und sich anmelden darf', function () {
    Notification::fake();
    $admin = User::factory()->admin()->create();
    $newUsers = User::factory()->count(2)->withoutPassword()->create();
    $registered = User::factory()->create();
    $inactive = User::factory()->withoutPassword()->inactive()->create();

    $this->actingAs($admin)
        ->post('/admin/access-links/send', ['users' => [...$newUsers->modelKeys(), $registered->id, $inactive->id]])
        ->assertSessionHas('success', '2 Zugangslinks sind unterwegs.');

    Notification::assertSentTo($newUsers, FirstLoginLink::class);
    Notification::assertNotSentTo([$registered, $inactive], FirstLoginLink::class);
});

it('lässt nur Administratoren Zugangslinks verschicken', function () {
    Notification::fake();
    $user = User::factory()->withoutPassword()->create();

    $this->actingAs(User::factory()->create())->post('/admin/access-links/send', ['users' => [$user->id]])->assertForbidden();

    Notification::assertNothingSent();
});

it('sagt, wenn die E-Mail nicht verschickt werden konnte', function (array $mailConfig, string $message) {
    config($mailConfig);
    $admin = User::factory()->admin()->create();
    $user = User::factory()->withoutPassword()->create();

    $this->actingAs($admin)->post('/admin/access-links/send', ['users' => [$user->id]])
        ->assertSessionMissing('success')
        ->assertSessionHas('error', $message);
})->with([
    'Mailversand nicht eingerichtet' => [
        ['mail.default' => 'log'],
        'Der E-Mail-Versand ist auf diesem Server noch nicht eingerichtet.',
    ],
    'Mailserver nicht erreichbar' => [
        ['mail.default' => 'smtp', 'mail.mailers.smtp.host' => '127.0.0.1', 'mail.mailers.smtp.port' => 1],
        'Der Mailserver hat die E-Mail nicht angenommen. Bitte prüfen Sie die Zugangsdaten.',
    ],
]);
