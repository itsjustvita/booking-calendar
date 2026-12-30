<?php

use App\Models\Booking;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Schreibt einen Export der alten App mit den angegebenen Benutzern und Buchungen und gibt seinen Pfad zurück.
 *
 * @param  array<int, array<string, string|int|null>>  $users
 * @param  array<int, array<string, string|int|null>>  $bookings
 */
function legacyDump(array $users, array $bookings = []): string
{
    $table = function (string $name, array $defaults, array $rows): string {
        $quote = fn (string|int|null $value): string => match (true) {
            $value === null => 'NULL',
            is_int($value) => (string) $value,
            default => "'".strtr($value, ['\\' => '\\\\', "'" => "\\'", '"' => '\\"', "\n" => '\\n'])."'",
        };
        $columns = collect($defaults)->keys()->map(fn (string $column): string => "  `{$column}` text DEFAULT NULL,")->join("\n");
        $values = collect($rows)->map(fn (array $row): string => '('.collect([...$defaults, ...$row])->map($quote)->join(',').')')->join(',');

        return "CREATE TABLE `{$name}` (\n{$columns}\n  PRIMARY KEY (`id`)\n) ENGINE=InnoDB DEFAULT CHARSET=utf8;\n"
            .($rows === [] ? '' : "INSERT INTO `{$name}` VALUES {$values};\n");
    };

    Storage::fake('local');
    Storage::disk('local')->put('alt.sql', "-- MariaDB dump\n"
        .$table('calendar_details', [
            'id' => 1, 'userid' => 1, 'checkin' => '2027-02-05', 'checkout' => '2027-02-08', 'created' => '2026-12-01 09:00:00',
            'status' => 3, 'updated' => '2026-12-01 09:00:00', 'guestname' => 'Berta', 'guestphone' => '', 'note_en' => '',
        ], $bookings)
        .$table('sys_users', [
            'id' => 1, 'username' => 'berta', 'password' => sha1('altes-passwort'), 'email' => 'berta@example.com', 'fname' => 'Berta',
            'userlevel' => 7, 'created' => '2021-03-01 10:00:00', 'active' => 'y',
        ], $users));

    return Storage::disk('local')->path('alt.sql');
}

beforeEach(fn () => $this->travelTo('2026-12-30 18:00'));

it('übernimmt einen Benutzer ohne sein altes Passwort', function () {
    $dump = legacyDump(users: [['email' => 'Berta@Example.com ', 'created' => '2021-06-30 22:30:00']]);

    $this->artisan('legacy:import', ['file' => $dump])->assertSuccessful();

    $user = User::sole();
    expect($user)
        ->name->toBe('Berta')
        ->email->toBe('berta@example.com')
        ->password->toBeNull()
        ->isAdmin()->toBeFalse()
        ->isActive()->toBeTrue()
        ->and($user->created_at->toDateTimeString())->toBe('2021-07-01 00:30:00');
});

it('übernimmt Rolle und Sperre', function (array $legacyUser, bool $isAdmin, bool $isActive) {
    $this->artisan('legacy:import', ['file' => legacyDump(users: [$legacyUser])])->assertSuccessful();

    expect(User::sole())->isAdmin()->toBe($isAdmin)->isActive()->toBe($isActive);
})->with([
    'Administrator' => [['userlevel' => 9], true, true],
    'zweite Admin-Ebene' => [['userlevel' => 8], true, true],
    'Benutzer' => [['userlevel' => 7], false, true],
    'gesperrter Benutzer' => [['active' => 'b'], false, false],
]);

it('übernimmt eine Buchung mit Gastname, Bemerkung und Anlagezeit', function () {
    $dump = legacyDump(users: [['id' => 7]], bookings: [[
        'userid' => 7,
        'checkin' => '2027-02-05',
        'checkout' => '2027-02-08',
        'guestname' => "Berta's Schwester",
        'note_en' => "Salz fehlt &gt; bitte (2 kg); \"grob\"\nC:\\Hütte",
        'created' => '2026-12-01 09:00:00',
    ]]);

    $this->artisan('legacy:import', ['file' => $dump])->assertSuccessful();

    $booking = Booking::sole();
    expect($booking)
        ->user_id->toBe(User::sole()->id)
        ->titel->toBe("Berta's Schwester")
        ->beschreibung->toBe("Salz fehlt > bitte (2 kg); \"grob\"\nC:\\Hütte")
        ->and($booking->start_datum->toDateString())->toBe('2027-02-05')
        ->and($booking->end_datum->toDateString())->toBe('2027-02-08')
        ->and($booking->created_at->toDateTimeString())->toBe('2026-12-01 10:00:00');
});

it('übernimmt den Status', function (int $legacyStatus, bool $isConfirmed) {
    $dump = legacyDump(users: [[]], bookings: [['status' => $legacyStatus]]);

    $this->artisan('legacy:import', ['file' => $dump])->assertSuccessful();

    expect(Booking::sole()->isGebucht())->toBe($isConfirmed);
})->with([
    'Reservierung' => [2, false],
    'Buchung' => [3, true],
]);

it('lässt sich wiederholen, ohne etwas doppelt anzulegen', function () {
    $dump = legacyDump(users: [[]], bookings: [[]]);

    $this->artisan('legacy:import', ['file' => $dump])->assertSuccessful();
    $this->artisan('legacy:import', ['file' => $dump])
        ->expectsOutputToContain('Benutzer: 0 angelegt, 1 schon vorhanden')
        ->expectsOutputToContain('Buchungen: 0 übernommen, 1 schon vorhanden, 0 ausgelassen')
        ->assertSuccessful();

    expect(User::count())->toBe(1)->and(Booking::count())->toBe(1);
});

it('lässt ein vorhandenes Konto mit derselben E-Mail unverändert und ordnet ihm die Buchungen zu', function () {
    $existing = User::factory()->admin()->create(['name' => 'Berta Neu', 'email' => 'berta@example.com']);
    $password = $existing->password;

    $this->artisan('legacy:import', ['file' => legacyDump(users: [[]], bookings: [[]])])->assertSuccessful();

    expect(User::sole())
        ->name->toBe('Berta Neu')
        ->password->toBe($password)
        ->isAdmin()->toBeTrue()
        ->and(Booking::sole()->user_id)->toBe($existing->id);
});

it('lässt eine Buchung aus, wenn die Hütte dann schon belegt ist, und nennt sie', function () {
    Booking::factory()->stay('2027-02-07', '2027-02-10')->create();
    $dump = legacyDump(users: [[]], bookings: [['guestname' => 'Berta', 'checkin' => '2027-02-05', 'checkout' => '2027-02-08']]);

    $this->artisan('legacy:import', ['file' => $dump])
        ->expectsOutputToContain('Buchungen: 0 übernommen, 0 schon vorhanden, 1 ausgelassen')
        ->expectsOutputToContain('2027-02-05 bis 2027-02-08, Berta: schon belegt vom 7. bis 10. Februar 2027')
        ->assertSuccessful();

    expect(Booking::count())->toBe(1);
});

it('übernimmt Buchungen, die am Wechseltag aneinander anschließen', function () {
    $dump = legacyDump(users: [[]], bookings: [
        ['id' => 1, 'checkin' => '2027-02-05', 'checkout' => '2027-02-08'],
        ['id' => 2, 'checkin' => '2027-02-08', 'checkout' => '2027-02-10'],
    ]);

    $this->artisan('legacy:import', ['file' => $dump])->assertSuccessful();

    expect(Booking::count())->toBe(2);
});

it('lässt eine Buchung ohne gültigen Zeitraum oder ohne Benutzer aus', function (array $legacyBooking, string $reason) {
    $dump = legacyDump(users: [['id' => 1]], bookings: [$legacyBooking]);

    $this->artisan('legacy:import', ['file' => $dump])
        ->expectsOutputToContain($reason)
        ->assertSuccessful();

    expect(Booking::count())->toBe(0);
})->with([
    'ohne Anreise' => [['checkin' => '0000-00-00'], 'kein gültiger Zeitraum'],
    'ohne Abreise' => [['checkout' => '0000-00-00'], 'kein gültiger Zeitraum'],
    'Abreise am Anreisetag' => [['checkout' => '2027-02-05'], 'kein gültiger Zeitraum'],
    'unbekannter Benutzer' => [['userid' => 99], 'Benutzer fehlt im Export'],
]);

it('gibt den Zugangslink des Administrators aus, solange sich noch keiner anmelden kann', function () {
    $dump = legacyDump(users: [['id' => 1, 'userlevel' => 9], ['id' => 2, 'email' => 'gast@example.com']]);

    Artisan::call('legacy:import', ['file' => $dump]);

    expect(preg_match_all('~http\S+/first-login/\S+~', Artisan::output(), $links))->toBe(1);
    $this->get($links[0][0])->assertInertia(fn (Assert $page) => $page->where('user.email', 'berta@example.com'));
});

it('gibt keinen Zugangslink aus, wenn er nicht nötig ist', function (Closure $prepare, array $options) {
    $prepare();
    $dump = legacyDump(users: [['userlevel' => 9]]);

    $this->artisan('legacy:import', ['file' => $dump, ...$options])->doesntExpectOutputToContain('/first-login/')->assertSuccessful();
})->with([
    'ein Administrator kann sich anmelden' => [fn () => User::factory()->admin()->create(), []],
    'Probelauf' => [fn () => null, ['--dry-run' => true]],
]);

it('speichert im Probelauf nichts', function () {
    $dump = legacyDump(users: [[]], bookings: [[]]);

    $this->artisan('legacy:import', ['file' => $dump, '--dry-run' => true])
        ->expectsOutputToContain('Benutzer: 1 angelegt, 0 schon vorhanden')
        ->expectsOutputToContain('Buchungen: 1 übernommen, 0 schon vorhanden, 0 ausgelassen')
        ->expectsOutputToContain('Probelauf: Es wurde nichts gespeichert.')
        ->assertSuccessful();

    expect(User::count())->toBe(0)->and(Booking::count())->toBe(0);
});

it('bricht ab, wenn die Datei fehlt oder kein Export der alten App ist', function (Closure $file) {
    $this->artisan('legacy:import', ['file' => $file()])->assertFailed();

    expect(User::count())->toBe(0);
})->with([
    'Datei fehlt' => [fn (): string => '/gibt/es/nicht.sql'],
    'andere Datei' => [fn (): string => base_path('composer.json')],
]);
