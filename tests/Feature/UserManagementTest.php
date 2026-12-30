<?php

use App\Models\User;
use App\Models\UserCategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('liefert beim Bearbeiten die aktuelle Kategorie des Benutzers', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = UserCategory::factory()->create(['created_by' => $admin->id]);
    $user = User::factory()->create(['category_id' => $category->id]);

    // Ohne die geladene Kategorie zeigt das Formular "Keine Kategorie" und löscht sie beim Speichern.
    $this->actingAs($admin)
        ->get(route('admin.users.edit', $user))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/users/edit')
            ->where('user.category.id', $category->id));
});
