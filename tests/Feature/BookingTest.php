<?php

use App\Models\Booking;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Sleep;

beforeEach(function () {
    $this->travelTo('2026-12-30 17:45');
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function bookingData(string $arrival, string $departure, array $overrides = []): array
{
    return ['titel' => 'Winterurlaub', 'start_datum' => $arrival, 'end_datum' => $departure, ...$overrides];
}

it('legt eine Buchung als Reservierung an', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->from('/dashboard')
        ->post('/bookings', bookingData('2027-02-05', '2027-02-08', ['beschreibung' => 'Mit den Kindern']));

    $response->assertRedirect('/dashboard')->assertSessionHasNoErrors();
    $booking = Booking::sole();
    expect($booking->user_id)->toBe($user->id)
        ->and($booking->titel)->toBe('Winterurlaub')
        ->and($booking->beschreibung)->toBe('Mit den Kindern')
        ->and($booking->start_datum->toDateString())->toBe('2027-02-05')
        ->and($booking->end_datum->toDateString())->toBe('2027-02-08')
        ->and($booking->isReserviert())->toBeTrue();
});

it('erlaubt An- und Abreise am Wechseltag', function (string $arrival, string $departure) {
    Booking::factory()->stay('2027-02-05', '2027-02-08')->create();
    Booking::factory()->stay('2027-02-10', '2027-02-12')->create();

    $response = $this->actingAs(User::factory()->create())
        ->post('/bookings', bookingData($arrival, $departure));

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseCount('bookings', 3);
})->with([
    'Anreise am Abreisetag der Vorgänger' => ['2027-02-08', '2027-02-09'],
    'Abreise am Anreisetag der Nachfolger' => ['2027-02-03', '2027-02-05'],
    'Lücke zwischen zwei Aufenthalten' => ['2027-02-08', '2027-02-10'],
]);

it('lehnt überschneidende Zeiträume ab', function (string $arrival, string $departure) {
    Booking::factory()->stay('2027-02-05', '2027-02-08')->create();

    $response = $this->actingAs(User::factory()->create())
        ->post('/bookings', bookingData($arrival, $departure));

    $response->assertSessionHasErrors(['start_datum' => 'Belegt vom 5. bis 8. Februar 2027.']);
    $this->assertDatabaseCount('bookings', 1);
})->with([
    'Abreise einen Tag zu spät' => ['2027-02-04', '2027-02-06'],
    'Anreise einen Tag zu früh' => ['2027-02-07', '2027-02-09'],
    'gleicher Zeitraum' => ['2027-02-05', '2027-02-08'],
    'innerhalb' => ['2027-02-06', '2027-02-07'],
    'umschließend' => ['2027-02-04', '2027-02-09'],
]);

it('nennt alle belegten Zeiträume mit Monat und Jahr', function () {
    Booking::factory()->stay('2027-01-28', '2027-02-02')->create();
    Booking::factory()->stay('2026-12-31', '2027-01-03')->create();

    $response = $this->actingAs(User::factory()->create())
        ->post('/bookings', bookingData('2027-01-01', '2027-01-30'));

    $response->assertSessionHasErrors([
        'start_datum' => 'Belegt vom 31. Dezember 2026 bis 3. Januar 2027 und vom 28. Januar bis 2. Februar 2027.',
    ]);
});

it('vergleicht nur Kalendertage, auch wenn alte Einträge eine Uhrzeit enthalten', function () {
    Booking::factory()->stay('2027-02-05 23:59:59', '2027-02-08 23:59:59')->create();
    $user = User::factory()->create();

    $this->actingAs($user)->post('/bookings', bookingData('2027-02-08', '2027-02-09'))->assertSessionHasNoErrors();
    $this->actingAs($user)->post('/bookings', bookingData('2027-02-04', '2027-02-05'))->assertSessionHasNoErrors();

    $this->assertDatabaseCount('bookings', 3);
});

it('prüft die Angaben zur Buchung', function (array $overrides, string $field, string $message) {
    $response = $this->actingAs(User::factory()->create())
        ->post('/bookings', bookingData('2027-02-05', '2027-02-08', $overrides));

    $response->assertSessionHasErrors([$field => $message]);
    $this->assertDatabaseEmpty('bookings');
})->with([
    'ohne Titel' => [['titel' => ''], 'titel', 'Der Titel ist erforderlich.'],
    'Titel zu lang' => [['titel' => str_repeat('a', 256)], 'titel', 'Der Titel darf maximal 255 Zeichen lang sein.'],
    'Beschreibung zu lang' => [['beschreibung' => str_repeat('a', 1001)], 'beschreibung', 'Die Beschreibung darf maximal 1000 Zeichen lang sein.'],
    'ohne Anreise' => [['start_datum' => ''], 'start_datum', 'Das Anreisedatum ist erforderlich.'],
    'unlesbare Anreise' => [['start_datum' => 'kein-datum'], 'start_datum', 'Das Anreisedatum muss ein gültiges Datum sein.'],
    'Anreise gestern' => [['start_datum' => '2026-12-29'], 'start_datum', 'Das Anreisedatum darf nicht in der Vergangenheit liegen.'],
    'unlesbare Abreise' => [['end_datum' => '2027-02-31'], 'end_datum', 'Das Abreisedatum muss ein gültiges Datum sein.'],
    'Abreise am Anreisetag' => [['end_datum' => '2027-02-05'], 'end_datum', 'Das Abreisedatum muss nach dem Anreisedatum liegen.'],
]);

it('erlaubt eine Anreise am selben Tag', function () {
    $response = $this->actingAs(User::factory()->create())
        ->post('/bookings', bookingData('2026-12-30', '2026-12-31'));

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseCount('bookings', 1);
});

it('speichert nicht, solange gerade eine andere Buchung geprüft wird', function () {
    Sleep::fake(syncWithCarbon: true);
    Cache::lock('bookings', 60)->get();

    $response = $this->actingAs(User::factory()->create())
        ->post('/bookings', bookingData('2027-02-05', '2027-02-08'));

    $response->assertSessionHasErrors([
        'start_datum' => 'Gerade wird eine andere Buchung gespeichert. Bitte versuchen Sie es noch einmal.',
    ]);
    $this->assertDatabaseEmpty('bookings');
});

it('verlängert bis zum Anreisetag der Nachfolger, aber nicht darüber hinaus', function () {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->stay('2027-02-05', '2027-02-07')->create();
    Booking::factory()->stay('2027-02-08', '2027-02-10')->create();

    $this->actingAs($user)->put("/bookings/{$booking->id}", bookingData('2027-02-05', '2027-02-08'))
        ->assertSessionHasNoErrors();
    $this->actingAs($user)->put("/bookings/{$booking->id}", bookingData('2027-02-05', '2027-02-09'))
        ->assertSessionHasErrors(['start_datum' => 'Belegt vom 8. bis 10. Februar 2027.']);

    expect($booking->refresh()->end_datum->toDateString())->toBe('2027-02-08');
});

it('lässt Admins laufende Aufenthalte verlängern', function () {
    $booking = Booking::factory()->stay('2026-12-28', '2027-01-02')->create();

    $response = $this->actingAs(User::factory()->admin()->create())
        ->put("/bookings/{$booking->id}", bookingData('2026-12-28', '2027-01-04'));

    $response->assertSessionHasNoErrors();
    expect($booking->refresh()->end_datum->toDateString())->toBe('2027-01-04');
});

it('verschiebt keine Anreise in die Vergangenheit', function () {
    $booking = Booking::factory()->stay('2026-12-28', '2027-01-02')->create();

    $response = $this->actingAs(User::factory()->admin()->create())
        ->put("/bookings/{$booking->id}", bookingData('2026-12-27', '2027-01-02'));

    $response->assertSessionHasErrors(['start_datum' => 'Das Anreisedatum darf nicht in der Vergangenheit liegen.']);
    expect($booking->refresh()->start_datum->toDateString())->toBe('2026-12-28');
});

it('lässt fremde Buchungen unverändert', function () {
    $booking = Booking::factory()->stay('2027-02-05', '2027-02-08')->create(['titel' => 'Original']);
    $stranger = User::factory()->create();

    $this->actingAs($stranger)->put("/bookings/{$booking->id}", bookingData('2027-02-05', '2027-02-08'))->assertForbidden();
    $this->actingAs($stranger)->delete("/bookings/{$booking->id}")->assertForbidden();

    expect($booking->refresh()->titel)->toBe('Original');
});

it('löscht eine eigene Reservierung', function () {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->create();

    $response = $this->actingAs($user)->from('/dashboard')->delete("/bookings/{$booking->id}");

    $response->assertRedirect('/dashboard');
    $this->assertModelMissing($booking);
});

it('lässt Admins eine Reservierung bestätigen und wieder öffnen', function () {
    $booking = Booking::factory()->create();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->from('/dashboard')->patch("/bookings/{$booking->id}/confirm")->assertRedirect('/dashboard');
    expect($booking->refresh()->isGebucht())->toBeTrue();

    $this->actingAs($admin)->from('/dashboard')->patch("/bookings/{$booking->id}/reopen")->assertRedirect('/dashboard');
    expect($booking->refresh()->isReserviert())->toBeTrue();
});

it('verbietet Gästen das Bestätigen', function (string $action) {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->create();

    $response = $this->actingAs($user)->patch("/bookings/{$booking->id}/{$action}");

    $response->assertForbidden();
    expect($booking->refresh()->isReserviert())->toBeTrue();
})->with(['confirm', 'reopen']);
