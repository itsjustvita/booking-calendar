<?php

use App\Models\Booking;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo('2026-12-30 17:45');
});

it('teilt jeden Tag in Vormittag und Nachmittag', function (string $date, array $expected) {
    $departing = Booking::factory()->stay('2027-02-05', '2027-02-08')->create();
    $arriving = Booking::factory()->stay('2027-02-08', '2027-02-10')->create();

    $response = $this->actingAs(User::factory()->create())->get('/year-calendar?year=2027');

    $day = collect($response->inertiaProps('months.1.days'))->firstWhere('date', $date);
    $names = [$departing->id => 'erste', $arriving->id => 'zweite', null => 'frei'];
    expect([$names[$day['morning']], $names[$day['afternoon']]])->toBe($expected);
})->with([
    'Tag davor' => ['2027-02-04', ['frei', 'frei']],
    'Anreisetag' => ['2027-02-05', ['frei', 'erste']],
    'mittendrin' => ['2027-02-06', ['erste', 'erste']],
    'Wechseltag' => ['2027-02-08', ['erste', 'zweite']],
    'Abreisetag' => ['2027-02-10', ['zweite', 'frei']],
    'Tag danach' => ['2027-02-11', ['frei', 'frei']],
]);

it('zeigt den Wechseltag auch am Monatsersten', function () {
    $departing = Booking::factory()->stay('2027-01-28', '2027-02-01')->create();
    $arriving = Booking::factory()->stay('2027-02-01', '2027-02-04')->create();

    $response = $this->actingAs(User::factory()->create())->get('/year-calendar?year=2027');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('months.1.days.0', [
            'date' => '2027-02-01',
            'morning' => $departing->id,
            'afternoon' => $arriving->id,
        ]));
});

it('teilt den Wechseltag auch, wenn eine Uhrzeit mitgespeichert wurde', function () {
    $departing = Booking::factory()->stay('2027-02-05 23:59:59', '2027-02-08 23:59:59')->create();
    $arriving = Booking::factory()->stay('2027-02-08', '2027-02-10')->create();

    $response = $this->actingAs(User::factory()->create())->get('/year-calendar?year=2027');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('months.1.days.4', ['date' => '2027-02-05', 'morning' => null, 'afternoon' => $departing->id])
        ->where('months.1.days.7', ['date' => '2027-02-08', 'morning' => $departing->id, 'afternoon' => $arriving->id]));
});

it('liefert zwölf Monate mit deutschen Namen und allen Tagen', function () {
    $response = $this->actingAs(User::factory()->create())->get('/year-calendar?year=2028');

    $response->assertInertia(fn (Assert $page) => $page
        ->component('year-calendar')
        ->where('year', 2028)
        ->has('months', 12)
        ->where('months.1.name', 'Februar')
        ->has('months.1.days', 29)
        ->where('months.2.name', 'März')
        ->has('months.11.days', 31));
});

it('zählt nur die Nächte des gewählten Jahres', function () {
    Booking::factory()->stay('2026-12-28', '2027-01-03')->create();
    Booking::factory()->stay('2026-07-10', '2026-07-12')->create();
    $user = User::factory()->create();

    $this->actingAs($user)->get('/year-calendar?year=2026')->assertInertia(fn (Assert $page) => $page
        ->where('statistics', ['bookings' => 2, 'nights' => 6, 'busiest_month' => ['name' => 'Dezember', 'nights' => 4]]));
    $this->actingAs($user)->get('/year-calendar?year=2027')->assertInertia(fn (Assert $page) => $page
        ->where('statistics', ['bookings' => 1, 'nights' => 2, 'busiest_month' => ['name' => 'Januar', 'nights' => 2]]));
});

it('kommt ohne Buchungen aus', function () {
    $response = $this->actingAs(User::factory()->create())->get('/year-calendar?year=2027');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('statistics', ['bookings' => 0, 'nights' => 0, 'busiest_month' => null])
        ->has('bookings', 0));
});

it('zeigt bei unlesbaren Jahreszahlen das aktuelle Jahr', function (string $year) {
    $response = $this->actingAs(User::factory()->create())->get("/year-calendar?year={$year}");

    $response->assertOk()->assertInertia(fn (Assert $page) => $page->where('year', 2026));
})->with(['abc', 'NaN', '0', '99999']);

it('liefert die belegten Zeiträume ab heute für die Auswahl', function () {
    Booking::factory()->stay('2026-12-28', '2026-12-30')->create();
    Booking::factory()->stay('2027-08-01', '2027-08-08')->create();
    Booking::factory()->stay('2026-12-30', '2027-01-02')->create();

    $response = $this->actingAs(User::factory()->create())->get('/year-calendar?year=2026');

    $response->assertInertia(fn (Assert $page) => $page->where('bookedStays', [
        ['start_datum' => '2026-12-30', 'end_datum' => '2027-01-02'],
        ['start_datum' => '2027-08-01', 'end_datum' => '2027-08-08'],
    ]));
});
