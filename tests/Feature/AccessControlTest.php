<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Booking;
use App\Models\LogbookComment;
use App\Models\LogbookEntry;
use App\Models\LogbookLike;
use App\Models\LogbookPhoto;
use App\Models\Todo;
use App\Models\TodoComment;
use App\Models\User;
use App\Models\UserCategory;
use Illuminate\Routing\Route;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route as Routes;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Diese Adressen darf jeder ohne Anmeldung aufrufen. Alle anderen, auch neue, brauchen eine.
 */
const PUBLIC_ROUTES = [
    '/', 'up', 'manifest.json', 'login', 'register', 'forgot-password', 'reset-password', 'reset-password/{token}', 'first-login', 'first-login/{token}',
    'storage/{path}',
];

/**
 * Alle geschützten Aufrufe der App, mit vorhandenen Datensätzen in der Adresse.
 *
 * @return Collection<int, array{method: string, uri: string}>
 */
function protectedRequests(): Collection
{
    $ids = [
        '{user}' => User::factory()->create()->id,
        '{booking}' => Booking::factory()->create()->id,
        '{todo}' => ($todo = Todo::factory()->create())->id,
        '{comment}' => TodoComment::factory()->for($todo)->create()->id,
        '{category}' => UserCategory::factory()->create()->id,
        '{entry}' => ($entry = LogbookEntry::factory()->create())->id,
        '{logbookComment}' => LogbookComment::factory()->for($entry, 'entry')->create()->id,
        '{photo}' => LogbookPhoto::factory()->for($entry, 'entry')->create()->id,
        '{size}' => 'large',
        '{id}' => 1,
        '{hash}' => 'x',
    ];

    return collect(Routes::getRoutes()->getRoutes())
        ->reject(fn (Route $route): bool => in_array($route->uri(), PUBLIC_ROUTES) || str_starts_with($route->uri(), '_'))
        ->flatMap(fn (Route $route): array => array_map(
            fn (string $method): array => ['method' => $method, 'uri' => strtr($route->uri(), $ids)],
            array_diff($route->methods(), ['HEAD', 'OPTIONS', 'QUERY']),
        ))
        ->values();
}

/**
 * @return Collection<int, array{method: string, uri: string}>
 */
function adminRequests(): Collection
{
    return protectedRequests()->filter(fn (array $request): bool => str_starts_with($request['uri'], 'admin/') || str_starts_with($request['uri'], 'settings/admin'));
}

it('verlangt überall eine Anmeldung, außer auf den öffentlichen Seiten', function () {
    $open = protectedRequests()->reject(
        fn (array $request): bool => $this->call($request['method'], $request['uri'])->isRedirect(url('/login')),
    );

    expect($open->all())->toBe([]);
});

it('lässt deaktivierte Konten nirgends mehr hinein', function () {
    $requests = protectedRequests();
    $inactive = User::factory()->admin()->inactive()->create();

    $open = $requests->reject(
        fn (array $request): bool => $this->actingAs($inactive)->call($request['method'], $request['uri'])->isRedirect(url('/login')),
    );

    expect($open->all())->toBe([]);
});

it('sperrt die gesamte Verwaltung für normale Benutzer', function () {
    $requests = adminRequests();
    $user = User::factory()->create();

    $open = $requests->reject(
        fn (array $request): bool => $this->actingAs($user)->call($request['method'], $request['uri'])->isForbidden(),
    );

    expect($requests)->not->toBeEmpty()
        ->and($open->all())->toBe([]);
});

it('öffnet Administratoren alle Seiten der Verwaltung', function () {
    $pages = adminRequests()->where('method', 'GET');
    $admin = User::factory()->admin()->create();

    $closed = $pages->reject(fn (array $request): bool => $this->actingAs($admin)->get($request['uri'])->isOk());

    expect($pages)->not->toBeEmpty()
        ->and($closed->all())->toBe([]);
});

it('zeigt bei To-Dos und Kommentaren nur die Namen der anderen Benutzer', function (string $page) {
    $other = User::factory()->create(['name' => 'Berta Beispiel', 'email' => 'berta@example.com']);
    $todo = Todo::factory()->for($other, 'creator')->create();
    $comment = TodoComment::factory()->for($todo)->for($other)->create();
    TodoComment::factory()->for($todo)->for($other)->create(['parent_id' => $comment->id]);

    $response = $this->actingAs(User::factory()->create())->get(str_replace('{todo}', $todo->id, $page))->assertOk();

    expect(json_encode($response->inertiaPage()['props']))
        ->toContain('Berta Beispiel')
        ->not->toContain('berta@example.com');
})->with(['/todos', '/todos/{todo}']);

it('zeigt auf Hüttagram nur die Namen der anderen Benutzer', function () {
    $other = User::factory()->create(['name' => 'Berta Beispiel', 'email' => 'berta@example.com']);
    $entry = LogbookEntry::factory()->for($other)->create();
    LogbookComment::factory()->for($entry, 'entry')->for($other)->create();
    LogbookLike::factory()->for($entry, 'entry')->for($other)->create();
    $this->actingAs(User::factory()->create());

    $list = json_encode($this->get('/logbook')->assertOk()->inertiaPage()['props']);
    $entryAfterLike = $this->putJson("/logbook/{$entry->id}/like")->assertOk()->getContent();

    expect([$list, $entryAfterLike])->each->toContain('Berta Beispiel')->not->toContain('berta@example.com');
});

it('übernimmt keine Rechte aus Formularen, die sie nicht vergeben dürfen', function (string $method, string $uri, array $data) {
    $this->travelTo('2026-12-30 18:00');
    $user = User::factory()->create();
    $other = User::factory()->create();

    $this->actingAs($user)->call($method, $uri, [
        ...$data, 'role' => 'admin', 'status' => 'gebucht', 'user_id' => $other->id, 'created_by' => $other->id,
    ])->assertSessionHasNoErrors();

    expect($user->fresh()->isAdmin())->toBeFalse()
        ->and(Booking::reserviert()->whereBelongsTo($user)->count())->toBe(Booking::count())
        ->and(Todo::offen()->whereBelongsTo($user, 'creator')->count())->toBe(Todo::count());
})->with([
    'Profil' => ['PATCH', '/settings/profile', ['name' => 'Neuer Name', 'email' => 'neu@example.com']],
    'Buchung' => ['POST', '/bookings', ['titel' => 'Skitage', 'start_datum' => '2027-02-05', 'end_datum' => '2027-02-08']],
    'To-Do' => ['POST', '/todos', ['titel' => 'Holz holen', 'prioritaet' => 2]],
]);

it('gibt bei der Registrierung weder Adminrechte noch sofortigen Zugang', function () {
    $this->post('/register', [
        'name' => 'Neu', 'email' => 'neu@example.com', 'password' => 'geheim-1234', 'password_confirmation' => 'geheim-1234',
        'role' => 'admin', 'is_active' => true,
    ]);

    $user = User::firstWhere('email', 'neu@example.com');

    expect($user->isAdmin())->toBeFalse()->and($user->isActive())->toBeFalse();
});

it('schützt bestätigte und laufende Aufenthalte auch, wenn ein Benutzer sein Konto löscht', function (string $arrival, string $status) {
    $this->travelTo('2026-12-30 18:00');
    $user = User::factory()->create();
    Booking::factory()->for($user)->stay($arrival, '2027-02-08')->create(['status' => $status]);

    $this->actingAs($user)->delete('/settings/profile', ['password' => 'password'])->assertSessionHasErrors('password');

    expect($user->fresh())->not->toBeNull()->and(Booking::count())->toBe(1);
})->with([
    'bestätigt' => ['2027-02-05', 'gebucht'],
    'läuft seit gestern' => ['2026-12-29', 'reserviert'],
]);

it('lässt ein Konto löschen, wenn nur noch vergangene oder unbestätigte Aufenthalte daran hängen', function () {
    $this->travelTo('2026-12-30 18:00');
    $user = User::factory()->create();
    Booking::factory()->for($user)->stay('2026-02-05', '2026-02-08')->gebucht()->create();
    Booking::factory()->for($user)->stay('2027-02-05', '2027-02-08')->create();

    $this->actingAs($user)->delete('/settings/profile', ['password' => 'password'])->assertSessionHasNoErrors();

    expect($user->fresh())->toBeNull();
});

it('beendet andere Anmeldungen, sobald das Passwort geändert wurde', function () {
    $user = User::factory()->create();
    $this->post('/login', ['email' => $user->email, 'password' => 'password']);
    $this->get('/dashboard')->assertOk();

    User::find($user->id)->update(['password' => Hash::make('vom-admin-geaendert')]);
    auth()->forgetGuards();

    $this->get('/dashboard')->assertRedirect('/login');
});

it('lässt die eigene Anmeldung bestehen, wenn man sein Passwort selbst ändert', function () {
    $user = User::factory()->create();
    $this->post('/login', ['email' => $user->email, 'password' => 'password']);
    $this->put('/settings/password', [
        'current_password' => 'password', 'password' => 'neues-passwort', 'password_confirmation' => 'neues-passwort',
    ])->assertSessionHasNoErrors();
    auth()->forgetGuards();

    $this->get('/dashboard')->assertOk()->assertInertia(fn (Assert $page) => $page->where('auth.user.id', $user->id));
});

it('lässt Administratoren sich nicht selbst aussperren', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->create();

    $this->actingAs($admin)->put("/admin/users/{$admin->id}", [
        'name' => $admin->name, 'email' => $admin->email, 'role' => 'admin', 'is_active' => false,
    ])->assertSessionHasErrors('is_active');

    expect($admin->fresh()->isActive())->toBeTrue();
});

it('zeigt statt einer Fehlerseite den aktuellen Stand, wenn ein Recht inzwischen weggefallen ist', function () {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->stay('2027-02-05', '2027-02-08')->gebucht()->create();

    $this->actingAs($user)->from('/booking-overview?year=2027')
        ->delete("/bookings/{$booking->id}", [], ['X-Inertia' => 'true'])
        ->assertRedirect('/booking-overview?year=2027')
        ->assertSessionHas('error');

    expect($booking->fresh())->not->toBeNull();
});

it('führt aus der Verwaltung zum Dashboard, sobald jemand kein Administrator mehr ist', function () {
    $this->actingAs(User::factory()->create())->from('/admin/users')
        ->get('/admin/users', ['X-Inertia' => 'true', 'X-Inertia-Version' => (string) app(HandleInertiaRequests::class)->version(request())])
        ->assertRedirect('/dashboard')
        ->assertSessionHas('error');
});
