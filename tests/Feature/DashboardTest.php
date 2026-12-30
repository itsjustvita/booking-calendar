<?php

use App\Models\Booking;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->travelTo('2026-12-30 17:45');
    Sleep::fake();
});

test('guests are redirected to the login page', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

test('authenticated users can visit the dashboard', function () {
    $this->actingAs($user = User::factory()->create());

    $this->get('/dashboard')->assertOk();
});

it('zeigt ohne Angabe den aktuellen Monat mit deutschem Namen', function () {
    $response = $this->actingAs(User::factory()->create())->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('month.year', 2026)
        ->where('month.month', 12)
        ->where('month.name', 'Dezember')
        ->has('month.days', 31));
});

it('kennt das heutige Datum und die festen An- und Abreisezeiten', function () {
    config(['cabin.arrival_from' => '16:00', 'cabin.departure_until' => '11:00']);

    $response = $this->actingAs(User::factory()->create())->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('today', '2026-12-30')
        ->where('stayTimes', ['arrivalFrom' => '16:00', 'departureUntil' => '11:00']));
});

it('zeigt bei unlesbaren Angaben den aktuellen Monat', function (string $query) {
    $response = $this->actingAs(User::factory()->create())->get("/dashboard?{$query}");

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('month.year', 2026)
        ->where('month.month', 12));
})->with(['year=NaN&month=NaN', 'year=abc&month=13', 'year=0&month=0']);

it('blättert über das Jahr 2030 hinaus', function () {
    $response = $this->actingAs(User::factory()->create())->get('/dashboard?year=2031&month=1');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('month.year', 2031)
        ->where('month.name', 'Januar'));
});

it('zeigt eine Abreise am Monatsersten und die Buchung dazu', function () {
    $booking = Booking::factory()->stay('2027-01-28', '2027-02-01')->create();

    $response = $this->actingAs(User::factory()->create())->get('/dashboard?year=2027&month=2');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('month.days.0', ['date' => '2027-02-01', 'morning' => $booking->id, 'afternoon' => null])
        ->has('bookings', 1)
        ->where('bookings.0.id', $booking->id));
});

it('berechnet die Auslastung aus belegten Nächten', function () {
    Booking::factory()->stay('2026-11-29', '2026-12-03')->create();
    Booking::factory()->stay('2026-12-09', '2026-12-11')->create();
    Booking::factory()->stay('2026-12-16', '2026-12-18')->create();
    Booking::factory()->stay('2026-12-28', '2027-01-04')->create();
    Booking::factory()->stay('2026-11-20', '2026-12-01')->create();

    $response = $this->actingAs(User::factory()->create())->get('/dashboard?year=2026&month=12');

    // 1.–3., 9.–11., 16.–18. und 28.–31. Dezember: 2 + 2 + 2 + 4 von 31 Nächten.
    $response->assertInertia(fn (Assert $page) => $page
        ->where('statistics.bookings', 4)
        ->where('statistics.nights', 10)
        ->where('statistics.occupancy', 32));
});

it('zählt Anreisen von heute bis in 30 Tagen', function () {
    Booking::factory()->stay('2026-12-29', '2026-12-30')->create();
    Booking::factory()->stay('2026-12-30', '2027-01-02')->create();
    Booking::factory()->stay('2027-01-29', '2027-01-30')->create();
    Booking::factory()->stay('2027-01-30', '2027-02-02')->create();

    $response = $this->actingAs(User::factory()->create())->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page->where('statistics.upcoming', 2));
});

it('listet kommende Buchungen ab heute mit allen Angaben für den Dialog', function () {
    $user = User::factory()->create();
    Booking::factory()->stay('2026-12-28', '2026-12-30')->create();
    $later = Booking::factory()->for($user)->stay('2027-02-05', '2027-02-08')->create();
    $today = Booking::factory()->stay('2026-12-30', '2027-01-02')->create();

    $response = $this->actingAs($user)->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page
        ->has('upcoming', 2)
        ->where('upcoming.0.id', $today->id)
        ->where('upcoming.0.can_edit', false)
        ->where('upcoming.1.id', $later->id)
        ->where('upcoming.1.start_datum', '2027-02-05')
        ->where('upcoming.1.nights', 3)
        ->where('upcoming.1.can_edit', true));
});

it('zeigt am Wechseltag, wer heute abreist und wer kommt', function () {
    $arriving = Booking::factory()->stay('2026-12-30', '2027-01-02')->create();
    $departing = Booking::factory()->stay('2026-12-28', '2026-12-30')->create();
    $next = Booking::factory()->stay('2027-01-05', '2027-01-08')->create();

    $response = $this->actingAs(User::factory()->create())->get('/dashboard?year=2027&month=6');

    $response->assertInertia(fn (Assert $page) => $page
        ->has('todayBookings', 2)
        ->where('todayBookings.0.id', $departing->id)
        ->where('todayBookings.1.id', $arriving->id)
        ->where('nextBooking.id', $next->id));
});

it('meldet eine leere Hütte ohne weitere Anreise', function () {
    Booking::factory()->stay('2026-12-01', '2026-12-05')->create();

    $response = $this->actingAs(User::factory()->create())->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page
        ->has('todayBookings', 0)
        ->where('nextBooking', null));
});

it('zählt heute fällige To-Dos nicht als überfällig', function () {
    Todo::factory()->offen()->create(['faelligkeitsdatum' => '2026-12-30']);
    Todo::factory()->offen()->create(['faelligkeitsdatum' => '2026-12-29']);
    Todo::factory()->erledigt()->create(['faelligkeitsdatum' => '2026-12-29']);

    $response = $this->actingAs(User::factory()->create())->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('todoStats', ['total' => 3, 'open' => 2, 'completed' => 1, 'overdue' => 1]));
});

it('fragt die Datenbank nicht mehrfach dasselbe', function () {
    Booking::factory()->count(3)->create();
    $user = User::factory()->create();
    DB::enableQueryLog();

    $this->actingAs($user)->get('/dashboard')->assertOk();

    $repeated = collect(DB::getQueryLog())
        ->countBy(fn (array $query): string => $query['query'].json_encode($query['bindings']))
        ->filter(fn (int $count): bool => $count > 1);
    expect($repeated)->toBeEmpty();
});

it('zeigt das aktuelle Wetter und die Vorhersage der nächsten drei Tage', function () {
    Http::fake(['api.open-meteo.com/*' => Http::response([
        'current' => ['temperature_2m' => -2.6, 'relative_humidity_2m' => 81, 'wind_speed_10m' => 7.4, 'weather_code' => 71],
        'daily' => [
            'time' => ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'],
            'weather_code' => [71, 0, 3, 95, 1],
            'temperature_2m_max' => [-1.2, 0.4, 2.5, 3.6, 4.1],
        ],
    ])]);

    $response = $this->actingAs(User::factory()->create())->get('/dashboard');

    $response->assertInertia(fn (Assert $page) => $page->where('weatherData', [
        'temperature' => -3,
        'description' => 'Leichter Schneefall',
        'humidity' => 81,
        'windSpeed' => 7,
        'location' => 'Doren, Österreich',
        'forecast' => [
            ['date' => '2026-12-31', 'dayName' => 'Do.', 'temperature' => 0, 'description' => 'Klar'],
            ['date' => '2027-01-01', 'dayName' => 'Fr.', 'temperature' => 3, 'description' => 'Bewölkt'],
            ['date' => '2027-01-02', 'dayName' => 'Sa.', 'temperature' => 4, 'description' => 'Gewitter'],
        ],
    ]));
});

it('fragt einen ausgefallenen Wetterdienst erst nach fünf Minuten wieder', function () {
    Http::fake(['api.open-meteo.com/*' => Http::response(status: 500)]);
    $user = User::factory()->create();

    $this->actingAs($user)->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('weatherData', null));
    $attempts = Http::recorded()->count();
    expect($attempts)->toBeGreaterThan(0);

    $this->actingAs($user)->get('/dashboard')->assertOk();
    Http::assertSentCount($attempts);

    $this->travel(6)->minutes();
    $this->actingAs($user)->get('/dashboard')->assertOk();
    Http::assertSentCount($attempts * 2);
});
