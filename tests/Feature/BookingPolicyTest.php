<?php

use App\Models\Booking;
use App\Models\User;

beforeEach(function () {
    $this->travelTo('2026-12-30 17:45');
});

it('erlaubt Gästen Änderungen bis zum Ende des Anreisetags', function (string $arrival, bool $allowed) {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->stay($arrival, '2027-01-05')->create();

    expect($user->can('update', $booking))->toBe($allowed)
        ->and($user->can('delete', $booking))->toBe($allowed);
})->with([
    'Anreise morgen' => ['2026-12-31', true],
    'Anreise heute' => ['2026-12-30', true],
    'Anreise gestern' => ['2026-12-29', false],
]);

it('sperrt bestätigte Buchungen für Gäste', function () {
    $user = User::factory()->create();
    $booking = Booking::factory()->for($user)->stay('2027-02-05', '2027-02-08')->gebucht()->create();

    expect($user->can('update', $booking))->toBeFalse()
        ->and($user->can('delete', $booking))->toBeFalse();
});

it('sperrt fremde Buchungen für Gäste', function () {
    $booking = Booking::factory()->stay('2027-02-05', '2027-02-08')->create();
    $stranger = User::factory()->create();

    expect($stranger->can('update', $booking))->toBeFalse()
        ->and($stranger->can('delete', $booking))->toBeFalse()
        ->and($stranger->can('confirm', $booking))->toBeFalse();
});

it('erlaubt Admins alles, auch bei laufenden und bestätigten Aufenthalten', function () {
    $booking = Booking::factory()->stay('2026-12-20', '2027-01-05')->gebucht()->create();
    $admin = User::factory()->admin()->create();

    expect($admin->can('update', $booking))->toBeTrue()
        ->and($admin->can('delete', $booking))->toBeTrue()
        ->and($admin->can('confirm', $booking))->toBeTrue();
});
