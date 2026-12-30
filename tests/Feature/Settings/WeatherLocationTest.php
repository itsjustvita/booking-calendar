<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('merkt sich den Wetterstandort dauerhaft', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->patch('/settings/admin/weather-location', ['city' => 'Bregenz', 'country' => 'Österreich', 'lat' => 47.5, 'lon' => 9.74])
        ->assertRedirect('/settings/admin')
        ->assertSessionHas('success', 'Wetterstandort erfolgreich aktualisiert.');
    $this->travel(2)->years();

    $this->actingAs($admin)->get('/settings/admin')->assertInertia(fn (Assert $page) => $page
        ->where('weatherLocation', ['city' => 'Bregenz', 'country' => 'Österreich', 'coordinates' => ['lat' => 47.5, 'lon' => 9.74]]));
});
