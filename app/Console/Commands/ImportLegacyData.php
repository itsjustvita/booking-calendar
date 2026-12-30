<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

#[Signature('legacy:import
    {file : Der Export der alten Datenbank (.sql)}
    {--dry-run : Nur zeigen, was übernommen würde}')]
#[Description('Übernimmt Benutzer und Buchungen aus dem Datenbank-Export der alten Buchungs-App')]
class ImportLegacyData extends Command
{
    /**
     * The old app stores tentative bookings with this status. All others are confirmed.
     */
    private const string STATUS_TENTATIVE = '2';

    /**
     * From this level on, users of the old app are administrators.
     */
    private const int ADMIN_LEVEL = 8;

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $file = $this->argument('file');
        $dump = is_file($file) ? file_get_contents($file) : '';
        $legacyUsers = $this->rows($dump, 'sys_users');

        if ($legacyUsers->isEmpty()) {
            $this->components->error("In {$file} sind keine Benutzer der alten App. Ist das der richtige Export?");

            return self::FAILURE;
        }

        DB::beginTransaction();

        $users = $this->importUsers($legacyUsers);
        $this->importBookings($this->rows($dump, 'calendar_details'), $users);

        if ($this->option('dry-run')) {
            DB::rollBack();
            $this->line('Probelauf: Es wurde nichts gespeichert.');
        } else {
            DB::commit();
            $this->line('Neue Benutzer haben noch kein Passwort. Den Zugangslink dafür gibt es in der Benutzerverwaltung.');
            $this->letFirstAdminIn();
        }

        return self::SUCCESS;
    }

    /**
     * Show the access link of the administrators as long as none of them can log in and get it from the user management.
     */
    private function letFirstAdminIn(): void
    {
        $admins = User::active()->where('role', 'admin')->get();

        if ($admins->contains->has_password) {
            return;
        }

        foreach ($admins as $admin) {
            $this->line("Zugangslink für {$admin->name} (Administrator): {$admin->createFirstLoginLink()}");
        }
    }

    /**
     * Take over the users. Existing accounts with the same email address stay as they are.
     *
     * @param  Collection<int, array<string, string|null>>  $legacyUsers
     * @return Collection<string, User> The users by their id in the old app
     */
    private function importUsers(Collection $legacyUsers): Collection
    {
        $users = $legacyUsers->mapWithKeys(function (array $row): array {
            $user = User::firstOrNew(['email' => Str::lower(trim($row['email']))]);

            if (! $user->exists) {
                $user->forceFill([
                    'name' => $this->text($row['fname']),
                    'role' => $row['userlevel'] >= self::ADMIN_LEVEL ? 'admin' : 'user',
                    'is_active' => $row['active'] === 'y',
                    'created_at' => $this->localTime($row['created']),
                ])->save();
            }

            return [$row['id'] => $user];
        });

        $created = $users->where('wasRecentlyCreated', true)->count();
        $this->line("Benutzer: {$created} angelegt, ".($users->count() - $created).' schon vorhanden');

        return $users;
    }

    /**
     * Take over the bookings, except those for nights that are already taken.
     *
     * @param  Collection<int, array<string, string|null>>  $legacyBookings
     * @param  Collection<string, User>  $users
     */
    private function importBookings(Collection $legacyBookings, Collection $users): void
    {
        $existing = 0;
        $skipped = collect();

        foreach ($legacyBookings as $row) {
            $user = $users->get($row['userid']);

            if ($user && $this->isImported($row, $user)) {
                $existing++;

                continue;
            }

            if ($reason = $this->reasonToSkip($row, $user)) {
                $skipped->push("{$row['checkin']} bis {$row['checkout']}, {$row['guestname']}: {$reason}");

                continue;
            }

            $user->bookings()->make()->forceFill([
                'titel' => $this->text($row['guestname']) ?: $user->name,
                'beschreibung' => $this->text($row['note_en']) ?: null,
                'start_datum' => $row['checkin'],
                'end_datum' => $row['checkout'],
                'status' => $row['status'] === self::STATUS_TENTATIVE ? 'reserviert' : 'gebucht',
                'created_at' => $this->localTime($row['created']),
                'updated_at' => $this->localTime($row['updated']),
            ])->save();
        }

        $created = $legacyBookings->count() - $existing - $skipped->count();
        $this->line("Buchungen: {$created} übernommen, {$existing} schon vorhanden, {$skipped->count()} ausgelassen");
        $skipped->each(fn (string $booking) => $this->warn("  {$booking}"));
    }

    /**
     * @param  array<string, string|null>  $row
     */
    private function isImported(array $row, User $user): bool
    {
        return $user->bookings()
            ->whereDate('start_datum', $row['checkin'])
            ->whereDate('end_datum', $row['checkout'])
            ->exists();
    }

    /**
     * @param  array<string, string|null>  $row
     */
    private function reasonToSkip(array $row, ?User $user): ?string
    {
        if (! $user) {
            return 'Benutzer fehlt im Export';
        }

        if ($row['checkin'] <= '0000-00-00' || $row['checkout'] <= $row['checkin']) {
            return 'kein gültiger Zeitraum';
        }

        $conflict = Booking::overlapping($row['checkin'], $row['checkout'])->first();

        return $conflict ? "schon belegt vom {$conflict->period}" : null;
    }

    /**
     * The old app saved entered text with HTML entities.
     */
    private function text(?string $value): string
    {
        return trim(html_entity_decode((string) $value, ENT_QUOTES | ENT_HTML5));
    }

    /**
     * The export contains times in UTC.
     */
    private function localTime(?string $value): Carbon
    {
        return Carbon::parse($value ?? 'now', 'UTC')->setTimezone(config('app.timezone'));
    }

    /**
     * Read the rows of a table from the export.
     *
     * @return Collection<int, array<string, string|null>> The values by column name
     */
    private function rows(string $dump, string $table): Collection
    {
        // Text steht im Export in einfachen Anführungszeichen, Sonderzeichen darin nach einem Backslash.
        $string = "'(?:[^'\\\\]++|\\\\.)*+'";

        preg_match("/^CREATE TABLE `{$table}` \((.*?)^\)/ms", $dump, $definition);
        preg_match_all('/^\s+`(\w+)`/m', $definition[1] ?? '', $columns);
        preg_match_all("/^INSERT INTO `{$table}` VALUES((?:[^';]++|{$string})*+);/ms", $dump, $inserts);
        preg_match_all("/\(((?:[^'()]++|{$string})*+)\)/s", implode(',', $inserts[1]), $rows);

        return collect($rows[1])->map(function (string $row) use ($string, $columns): array {
            preg_match_all("/{$string}|[^,]++/s", $row, $values);

            return array_combine($columns[1], array_map($this->value(...), $values[0]));
        });
    }

    /**
     * Convert a value as written in the export.
     */
    private function value(string $literal): ?string
    {
        return match (true) {
            $literal === 'NULL' => null,
            str_starts_with($literal, "'") => stripcslashes(substr($literal, 1, -1)),
            default => $literal,
        };
    }
}
