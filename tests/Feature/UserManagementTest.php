<?php

use App\Models\Booking;
use App\Models\LogbookComment;
use App\Models\LogbookEntry;
use App\Models\Todo;
use App\Models\TodoComment;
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

it('listet alle Benutzer, noch nicht freigeschaltete zuerst', function () {
    $admin = User::factory()->admin()->create(['name' => 'Anna Admin']);
    User::factory()->count(20)->sequence(fn ($sequence) => ['name' => "Gast {$sequence->index}"])->create();
    $new = User::factory()->inactive()->create(['name' => 'Zoe Neu']);

    $response = $this->actingAs($admin)->get('/admin/users');

    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/users/index')
        ->has('users', 22)
        ->where('users.0.id', $new->id)
        ->where('users.1.id', $admin->id));
});

it('kennzeichnet Benutzer, die noch kein Passwort haben', function () {
    $admin = User::factory()->admin()->create(['name' => 'Anna']);
    User::factory()->withoutPassword()->create(['name' => 'Berta']);

    $this->actingAs($admin)->get('/admin/users')->assertInertia(fn (Assert $page) => $page
        ->where('users.0.has_password', true)
        ->where('users.1.has_password', false)
        ->missing('users.1.password'));
});

it('nennt vor dem Löschen, was mit dem Benutzer verloren geht', function () {
    $admin = User::factory()->admin()->create(['name' => 'Anna Admin']);
    $user = User::factory()->create(['name' => 'Bernd Benutzer']);
    Booking::factory()->count(2)->for($user)->create();
    $todo = Todo::factory()->create(['created_by' => $user->id]);
    TodoComment::factory()->count(3)->create(['todo_id' => $todo->id, 'user_id' => $user->id]);
    UserCategory::factory()->create(['created_by' => $user->id]);
    LogbookEntry::factory()->count(4)->for($user)->create();
    LogbookComment::factory()->count(5)->for($user)->for(LogbookEntry::factory()->for($admin), 'entry')->create();

    $response = $this->actingAs($admin)->get('/admin/users');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('users.1.bookings_count', 2)
        ->where('users.1.created_todos_count', 1)
        ->where('users.1.todo_comments_count', 3)
        ->where('users.1.created_categories_count', 1)
        ->where('users.1.logbook_entries_count', 4)
        ->where('users.1.logbook_comments_count', 5));
});

it('löscht einen Benutzer samt Buchungen', function () {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->create();

    $response = $this->actingAs(User::factory()->admin()->create())->delete("/admin/users/{$user->id}");

    $response->assertRedirect('/admin/users')->assertSessionHas('success');
    $this->assertModelMissing($user);
    $this->assertModelMissing($booking);
});

it('lässt den letzten aktiven Administrator Administrator und aktiv bleiben', function (array $changes) {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->inactive()->create();

    $response = $this->actingAs($admin)->put("/admin/users/{$admin->id}", [
        'name' => $admin->name, 'email' => $admin->email, 'role' => 'admin', 'is_active' => true, ...$changes,
    ]);

    $response->assertSessionHasErrors(['role' => 'Mindestens ein Administrator muss aktiv bleiben.']);
    expect($admin->refresh()->isAdmin())->toBeTrue()
        ->and($admin->isActive())->toBeTrue();
})->with([
    'herabstufen' => [['role' => 'user']],
    'deaktivieren' => [['is_active' => false]],
]);

it('erlaubt das Herabstufen, solange ein anderer Administrator aktiv ist', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->create();

    $response = $this->actingAs($admin)->put("/admin/users/{$admin->id}", [
        'name' => $admin->name, 'email' => $admin->email, 'role' => 'user', 'is_active' => true,
    ]);

    $response->assertSessionHasNoErrors();
    expect($admin->refresh()->isAdmin())->toBeFalse();
});

it('schaltet ein neues Konto frei', function () {
    $user = User::factory()->inactive()->create();

    $response = $this->actingAs(User::factory()->admin()->create())->patch("/admin/users/{$user->id}/toggle-active");

    $response->assertRedirect('/admin/users');
    expect($user->refresh()->isActive())->toBeTrue();
});

it('zeigt im Benutzerprofil die Buchungen mit Nächten und Status', function () {
    $user = User::factory()->create();
    Booking::factory()->for($user)->stay('2027-02-05', '2027-02-08')->gebucht()->create();
    Booking::factory()->for($user)->stay('2027-05-01', '2027-05-03')->create();

    $response = $this->actingAs(User::factory()->admin()->create())->get("/admin/users/{$user->id}");

    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/users/show')
        ->has('bookings', 2)
        ->where('bookings.0.start_datum', '2027-05-01')
        ->where('bookings.1.nights', 3)
        ->where('bookings.1.status_name', 'Gebucht'));
});

it('verwehrt Gästen die Benutzerverwaltung', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get('/admin/users')->assertForbidden();
    $this->actingAs($user)->patch("/admin/users/{$user->id}/toggle-active")->assertForbidden();
});

it('schützt das eigene Konto vor Löschen und Deaktivieren', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->delete("/admin/users/{$admin->id}")->assertSessionHas('error');
    $this->actingAs($admin)->patch("/admin/users/{$admin->id}/toggle-active")->assertSessionHas('error');

    expect($admin->refresh()->isActive())->toBeTrue();
});
