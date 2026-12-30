<?php

use App\Models\Todo;
use App\Models\User;

it('zeigt eine Erfolgsmeldung genau einmal auf der nächsten Seite', function () {
    $user = User::factory()->create();
    $todo = Todo::factory()->offen()->create();

    $next = $this->actingAs($user)->from('/todos')->followingRedirects()->patch("/todos/{$todo->id}/complete");
    $later = $this->actingAs($user)->get('/todos');

    expect($next->inertiaPage()['flash'] ?? null)
        ->toBe(['toast' => ['type' => 'success', 'message' => 'To-Do als erledigt markiert.']])
        ->and($later->inertiaPage()['flash'] ?? [])->toBe([]);
});

it('zeigt eine Fehlermeldung auf der nächsten Seite', function () {
    $admin = User::factory()->admin()->create();

    $next = $this->actingAs($admin)->followingRedirects()->delete("/admin/users/{$admin->id}");

    expect($next->inertiaPage()['flash'] ?? null)
        ->toBe(['toast' => ['type' => 'error', 'message' => 'Sie können Ihren eigenen Account nicht löschen.']]);
});
