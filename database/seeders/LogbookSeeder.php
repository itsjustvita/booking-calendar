<?php

namespace Database\Seeders;

use App\Models\LogbookPhoto;
use App\Models\User;
use Illuminate\Database\Seeder;

class LogbookSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users = User::all();

        if ($users->isEmpty()) {
            $this->command->info('Keine Benutzer gefunden. Bitte führen Sie zuerst den DatabaseSeeder aus.');

            return;
        }

        $entries = [
            [
                'text' => 'Alles winterfest gemacht. Das Holz reicht bis Februar.',
                'photos' => ['alpine-background.jpg'],
                'kommentare' => ['Danke fürs Schleppen!'],
                'tage' => 24,
            ],
            [
                'text' => null,
                'photos' => ['dashboard-background.jpg'],
                'kommentare' => [],
                'tage' => 9,
            ],
            [
                'text' => "Drei Tage Sonne, und kein Mensch auf dem Weg nach oben.\nDer Schlüssel hängt wieder am gewohnten Platz.",
                'photos' => ['dashboard-background.jpg', 'alpine-background.jpg'],
                'kommentare' => ['Wie schön!', 'Wir sind nächste Woche dran und freuen uns schon.', 'Lag oben noch Schnee?'],
                'tage' => 1,
            ],
        ];

        foreach ($entries as $data) {
            $createdAt = now()->subDays($data['tage']);

            $entry = $users->random()->logbookEntries()->make(['text' => $data['text']]);
            $entry->forceFill(['created_at' => $createdAt])->save();

            foreach ($data['photos'] as $photo) {
                $entry->photos()->save(LogbookPhoto::fromJpeg(public_path($photo)));
            }

            foreach ($data['kommentare'] as $number => $kommentar) {
                $entry->comments()
                    ->make(['user_id' => $users->random()->id, 'kommentar' => $kommentar])
                    ->forceFill(['created_at' => $createdAt->copy()->addHours($number + 1)])
                    ->save();
            }

            foreach ($users->random(min(4, $users->count())) as $user) {
                $entry->likes()->create(['user_id' => $user->id]);
            }
        }

        $this->command->info(count($entries).' Einträge auf Hüttagram wurden erstellt.');
    }
}
