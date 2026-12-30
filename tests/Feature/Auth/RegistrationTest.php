<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('registration screen can be rendered', function () {
    $response = $this->get('/register');

    $response->assertStatus(200);
});

test('new users can register and wait for activation', function () {
    $response = $this->post('/register', [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $response->assertRedirect('/login')->assertSessionHas(
        'status',
        'Ihr Konto ist angelegt. Sobald es ein Administrator freigeschaltet hat, können Sie sich anmelden.',
    );
    $this->assertGuest();
    $user = User::sole();
    expect($user->email)->toBe('test@example.com')
        ->and($user->isActive())->toBeFalse()
        ->and($user->isAdmin())->toBeFalse();
});
