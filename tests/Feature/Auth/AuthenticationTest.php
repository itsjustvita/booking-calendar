<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('login screen can be rendered', function () {
    $response = $this->get('/login');

    $response->assertStatus(200);
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post('/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/logout');

    $this->assertGuest();
    $response->assertRedirect('/');
});

it('macht nach der Abmeldung unlesbar, was der Browser von den Seiten davor behalten hat', function () {
    $this->actingAs(User::factory()->create());
    expect($this->get('/dashboard')->inertiaPage())->not->toHaveKey('clearHistory');

    $loginPage = $this->followingRedirects()->post('/logout')->inertiaPage();

    expect($loginPage['component'])->toBe('auth/login')
        ->and($loginPage['clearHistory'])->toBeTrue();
});

it('lässt nicht freigeschaltete Konten nicht hinein', function () {
    $user = User::factory()->inactive()->create();

    $response = $this->post('/login', ['email' => $user->email, 'password' => 'password']);

    $response->assertSessionHasErrors([
        'email' => 'Dieses Konto ist nicht freigeschaltet. Bitte wenden Sie sich an den Administrator.',
    ]);
    $this->assertGuest();
});

it('verrät bei falschem Passwort nicht, dass ein Konto gesperrt ist', function () {
    $user = User::factory()->inactive()->create();

    $response = $this->post('/login', ['email' => $user->email, 'password' => 'falsch']);

    $response->assertSessionHasErrors(['email' => 'E-Mail-Adresse oder Passwort stimmen nicht.']);
    $this->assertGuest();
});

it('beendet die laufende Sitzung, sobald ein Konto deaktiviert wird', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->get('/todos')->assertOk();

    User::whereKey($user->id)->update(['is_active' => false]);
    $response = $this->actingAs($user->fresh())->post('/todos', ['titel' => 'Noch schnell etwas', 'prioritaet' => 1]);

    $response->assertRedirect('/login')->assertSessionHasErrors('email');
    $this->assertGuest();
    $this->assertDatabaseEmpty('todos');
});
