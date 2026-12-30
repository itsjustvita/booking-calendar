<?php

use App\Models\User;

/*
 * Auf dem Server steht ein nginx vor der App. Er nimmt https an und reicht die Anfragen mit http weiter.
 */

it('erzeugt https-Adressen, wenn der Besucher über https kommt', function () {
    $this->get('http://huette.example', ['X-Forwarded-Proto' => 'https'])->assertRedirect('https://huette.example/login');
});

it('lässt sich keinen fremden Hostnamen unterschieben', function () {
    $this->get('http://huette.example', ['X-Forwarded-Host' => 'fremd.example'])->assertRedirect('http://huette.example/login');
});

it('sperrt nach zu vielen Fehlversuchen nur das Gerät, von dem sie kamen', function () {
    $user = User::factory()->create();
    foreach (range(1, 5) as $attempt) {
        $this->post('/login', ['email' => $user->email, 'password' => 'falsch'], ['X-Forwarded-For' => '203.0.113.1']);
    }

    $this->post('/login', ['email' => $user->email, 'password' => 'password'], ['X-Forwarded-For' => '203.0.113.2']);

    $this->assertAuthenticatedAs($user);
});
