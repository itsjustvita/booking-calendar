<?php

use App\Models\Booking;
use App\Models\User;
use App\Models\UserCategory;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo('2026-12-30 17:45');
});

it('zeigt die Buchungen des Jahres mit Nächten und Rechten', function () {
    $category = UserCategory::factory()->create(['name' => 'Familie', 'color' => '#ff0000']);
    $user = User::factory()->create(['name' => 'Lisa Weber', 'email' => 'weber@example.com', 'category_id' => $category->id]);
    $booking = Booking::factory()->for($user)->stay('2027-02-05', '2027-02-08')
        ->create(['titel' => 'Skiwochenende', 'beschreibung' => null]);
    Booking::factory()->stay('2028-02-05', '2028-02-08')->create();

    $response = $this->actingAs($user)->get('/booking-overview?year=2027');

    $response->assertInertia(fn (Assert $page) => $page
        ->component('booking-overview')
        ->where('bookings', [[
            'id' => $booking->id,
            'titel' => 'Skiwochenende',
            'beschreibung' => null,
            'start_datum' => '2027-02-05',
            'end_datum' => '2027-02-08',
            'nights' => 3,
            'period' => '5. bis 8. Februar 2027',
            'status' => 'reserviert',
            'status_name' => 'Reserviert',
            'created_at' => '2026-12-30T16:45:00.000000Z',
            'user' => [
                'id' => $user->id,
                'name' => 'Lisa Weber',
                'email' => 'weber@example.com',
                'category' => ['id' => $category->id, 'name' => 'Familie', 'color' => '#ff0000'],
            ],
            'can_edit' => true,
            'can_delete' => true,
            'can_confirm' => false,
        ]]));
});

it('wertet das Jahr nach Status und Nächten aus', function () {
    Booking::factory()->stay('2027-02-05', '2027-02-07')->gebucht()->create();
    Booking::factory()->stay('2027-03-26', '2027-03-29')->create();
    Booking::factory()->stay('2027-07-01', '2027-07-08')->create();

    $response = $this->actingAs(User::factory()->create())->get('/booking-overview?year=2027');

    $response->assertInertia(fn (Assert $page) => $page->where('statistics', [
        'total_bookings' => 3,
        'confirmed_bookings' => 1,
        'reserved_bookings' => 2,
        'total_nights' => 12,
        'average_stay' => 4,
        'busiest_month' => ['name' => 'Juli', 'nights' => 7],
    ]));
});

it('zählt Buchungen über Silvester in beiden Jahren anteilig', function () {
    Booking::factory()->stay('2026-12-28', '2027-01-03')->create();
    $user = User::factory()->create();

    $this->actingAs($user)->get('/booking-overview?year=2026')->assertInertia(fn (Assert $page) => $page
        ->has('bookings', 1)
        ->where('statistics.total_nights', 4)
        ->where('statistics.busiest_month', ['name' => 'Dezember', 'nights' => 4]));
    $this->actingAs($user)->get('/booking-overview?year=2027')->assertInertia(fn (Assert $page) => $page
        ->has('bookings', 1)
        ->where('statistics.total_nights', 2)
        ->where('statistics.busiest_month', ['name' => 'Januar', 'nights' => 2]));
});

it('bietet alle Jahre mit Buchungen und das gewählte Jahr an', function () {
    Booking::factory()->stay('2024-05-01', '2024-05-03')->create();
    Booking::factory()->stay('2026-12-28', '2027-01-03')->create();

    $response = $this->actingAs(User::factory()->create())->get('/booking-overview?year=2030');

    $response->assertInertia(fn (Assert $page) => $page
        ->where('availableYears', [2030, 2027, 2026, 2024])
        ->where('statistics.busiest_month', null)
        ->where('statistics.average_stay', 0));
});

it('zeigt bei einer unlesbaren Jahreszahl das aktuelle Jahr', function () {
    $response = $this->actingAs(User::factory()->create())->get('/booking-overview?year=abc');

    $response->assertOk()->assertInertia(fn (Assert $page) => $page->where('year', 2026));
});
