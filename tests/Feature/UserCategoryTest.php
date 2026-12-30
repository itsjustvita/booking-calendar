<?php

use App\Models\User;
use App\Models\UserCategory;
use Inertia\Testing\AssertableInertia as Assert;

it('legt eine Kategorie an und zeigt wieder die Liste', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->post('/admin/categories', ['name' => 'Familie', 'color' => '#ff0000']);

    $response->assertRedirect('/admin/settings')->assertSessionHas('success', 'Kategorie erfolgreich erstellt.');
    $this->assertDatabaseHas('user_categories', ['name' => 'Familie', 'color' => '#ff0000', 'created_by' => $admin->id]);
});

it('ändert eine Kategorie und zeigt wieder die Liste', function () {
    $category = UserCategory::factory()->create(['name' => 'Familie']);

    $response = $this->actingAs(User::factory()->admin()->create())
        ->put("/admin/categories/{$category->id}", ['name' => 'Verwandte', 'color' => '#00ff00']);

    $response->assertRedirect('/admin/settings')->assertSessionHas('success', 'Kategorie erfolgreich aktualisiert.');
    expect($category->refresh()->name)->toBe('Verwandte')
        ->and($category->color)->toBe('#00ff00');
});

it('löscht eine unbenutzte Kategorie', function () {
    $category = UserCategory::factory()->create();

    $response = $this->actingAs(User::factory()->admin()->create())->delete("/admin/categories/{$category->id}");

    $response->assertRedirect('/admin/settings')->assertSessionHas('success', 'Kategorie erfolgreich gelöscht.');
    $this->assertModelMissing($category);
});

it('behält eine Kategorie, die noch vergeben ist', function () {
    $category = UserCategory::factory()->create();
    User::factory()->create(['category_id' => $category->id]);

    $response = $this->actingAs(User::factory()->admin()->create())->delete("/admin/categories/{$category->id}");

    $response->assertRedirect('/admin/settings')
        ->assertSessionHas('error', 'Kategorie kann nicht gelöscht werden, da sie noch Benutzern zugewiesen ist.');
    $this->assertModelExists($category);
});

it('zeigt zu jeder Kategorie die Anzahl der Benutzer', function () {
    $category = UserCategory::factory()->create();
    User::factory()->count(2)->create(['category_id' => $category->id]);

    $response = $this->actingAs(User::factory()->admin()->create())->get('/admin/settings');

    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/settings/index')
        ->where('categories.0.users_count', 2)
        ->missing('categories.0.users'));
});

it('verwehrt Gästen die Kategorien', function () {
    $this->actingAs(User::factory()->create())
        ->post('/admin/categories', ['name' => 'Familie', 'color' => '#ff0000'])
        ->assertForbidden();

    $this->assertDatabaseEmpty('user_categories');
});
