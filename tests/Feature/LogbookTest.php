<?php

use App\Models\LogbookComment;
use App\Models\LogbookEntry;
use App\Models\LogbookLike;
use App\Models\LogbookPhoto;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

beforeEach(fn () => Storage::fake('local'));

/**
 * Ein Foto, wie es eine Kamera speichert: In der Datei stehen auch der Ort und das Gerät.
 */
function photoWithLocation(): UploadedFile
{
    $jpeg = UploadedFile::fake()->image('foto.jpg', 800, 600)->getContent();
    $details = "Exif\0\0GPSLatitude 47.1234 GPSLongitude 11.5678 Testkamera";

    // Hinter dem Anfang der Datei (2 Bytes) folgt der Abschnitt mit den Angaben der Kamera.
    return UploadedFile::fake()->createWithContent(
        'foto.jpg',
        substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($details) + 2).$details.substr($jpeg, 2),
    );
}

it('teilt mehrere Fotos mit einem Text', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/logbook', [
        'text' => 'Endlich Schnee!',
        'photos' => [UploadedFile::fake()->image('eins.jpg', 800, 600), UploadedFile::fake()->image('zwei.jpg', 600, 800)],
    ]);

    $response->assertRedirect('/logbook')->assertSessionHas('success');
    $entry = LogbookEntry::sole();
    expect($entry->user_id)->toBe($user->id)
        ->and($entry->text)->toBe('Endlich Schnee!')
        ->and($entry->photos->map->only(['width', 'height'])->all())->toBe([
            ['width' => 800, 'height' => 600],
            ['width' => 600, 'height' => 800],
        ]);
});

it('teilt ein Foto auch ohne Text', function () {
    $this->actingAs(User::factory()->create())
        ->post('/logbook', ['text' => '', 'photos' => [UploadedFile::fake()->image('foto.jpg')]])
        ->assertSessionHasNoErrors();

    expect(LogbookEntry::sole()->text)->toBeNull();
});

it('speichert einen Eintrag nur einmal, wenn er nach einer verlorenen Antwort noch einmal ankommt', function () {
    $entry = fn (): array => ['text' => 'Schnee!', 'photos' => [UploadedFile::fake()->image('foto.jpg')]];

    $this->actingAs(User::factory()->create())->post('/logbook', $entry());
    $this->post('/logbook', $entry())->assertRedirect('/logbook')->assertSessionHas('success');

    expect(LogbookEntry::count())->toBe(1)
        ->and(LogbookPhoto::count())->toBe(1)
        ->and(Storage::disk('local')->allFiles())->toHaveCount(2);
});

it('speichert ähnliche Einträge einzeln', function (Closure $change) {
    $user = User::factory()->create();
    $entry = ['text' => 'Schnee!', 'photos' => [UploadedFile::fake()->image('foto.jpg', 100, 100)]];
    $this->actingAs($user)->post('/logbook', $entry);

    $this->post('/logbook', [...$entry, ...$change($this)]);

    expect(LogbookEntry::count())->toBe(2)
        ->and(LogbookPhoto::pluck('logbook_entry_id')->unique())->toHaveCount(2);
})->with([
    'anderer Text' => fn (TestCase $test) => ['text' => 'Sonne!'],
    'anderes Foto' => fn (TestCase $test) => ['photos' => [UploadedFile::fake()->image('foto.jpg', 200, 100)]],
    'ein Foto mehr' => fn (TestCase $test) => ['photos' => [UploadedFile::fake()->image('foto.jpg', 100, 100), UploadedFile::fake()->image('foto.jpg', 100, 100)]],
    'andere Person' => function (TestCase $test) {
        $test->actingAs(User::factory()->create());

        return [];
    },
]);

it('zählt einen Zeilenumbruch als ein Zeichen, so wie das Textfeld', function () {
    $lines = implode("\r\n", array_fill(0, 200, 'neun Zei.')).'!'; // 200 × 9 Zeichen, 199 Umbrüche und 1 Zeichen

    $this->actingAs(User::factory()->create())
        ->post('/logbook', ['text' => $lines, 'photos' => [UploadedFile::fake()->image('foto.jpg')]])
        ->assertSessionHasNoErrors();

    expect(LogbookEntry::sole()->text)->toHaveLength(2000)->not->toContain("\r");
});

it('speichert jedes Foto groß und klein, vergrößert es aber nie', function (array $upload, array $large, array $small) {
    $this->actingAs(User::factory()->create())->post('/logbook', ['photos' => [UploadedFile::fake()->image('foto.jpg', ...$upload)]]);

    $photo = LogbookEntry::sole()->photos->sole();
    $sizeOf = fn (string $size): array => array_slice(getimagesizefromstring(Storage::disk('local')->get($photo->path($size))), 0, 2);

    expect($sizeOf('large'))->toBe($large)
        ->and($sizeOf('small'))->toBe($small)
        ->and([$photo->width, $photo->height])->toBe($large);
})->with([
    'quer' => [[4000, 3000], [1600, 1200], [640, 480]],
    'hoch' => [[3000, 4000], [1200, 1600], [480, 640]],
    'klein' => [[320, 200], [320, 200], [320, 200]],
]);

it('übernimmt weder den Aufnahmeort noch andere Angaben der Kamera', function () {
    $upload = photoWithLocation();
    expect($upload->getContent())->toContain('GPSLatitude');

    $this->actingAs(User::factory()->create())->post('/logbook', ['photos' => [$upload]])->assertSessionHasNoErrors();

    $files = Storage::disk('local')->allFiles();
    expect($files)->toHaveCount(2);
    foreach ($files as $file) {
        expect(Storage::disk('local')->get($file))->not->toContain('Exif')->not->toContain('GPSLatitude');
    }
});

it('verlangt mindestens ein Foto und begrenzt Fotos und Text', function (Closure $input, string $field, string $message) {
    $this->actingAs(User::factory()->create())->post('/logbook', $input())->assertSessionHasErrors([$field => $message]);

    expect(LogbookEntry::count())->toBe(0);
})->with([
    'kein Foto' => [
        fn () => ['text' => 'Nur Text'], 'photos', 'Bitte wählen Sie mindestens ein Foto aus.',
    ],
    'zu viele Fotos' => [
        fn () => ['photos' => array_fill(0, 11, UploadedFile::fake()->image('foto.jpg'))], 'photos', 'Ein Eintrag kann höchstens 10 Fotos haben.',
    ],
    'zu langer Text' => [
        fn () => ['text' => str_repeat('a', 2001), 'photos' => [UploadedFile::fake()->image('foto.jpg')]], 'text', 'Der Text darf höchstens 2000 Zeichen lang sein.',
    ],
]);

it('weist den ganzen Eintrag ab, wenn sich eines der Fotos nicht verarbeiten lässt', function (Closure $file) {
    $this->actingAs(User::factory()->create())
        ->post('/logbook', ['photos' => [UploadedFile::fake()->image('gut.jpg'), $file()]])
        ->assertSessionHasErrors(['photos.1' => 'Dieses Foto lässt sich nicht verarbeiten. Bitte wählen Sie ein anderes aus.']);

    expect(LogbookEntry::count())->toBe(0)
        ->and(Storage::disk('local')->allFiles())->toBe([]);
})->with([
    'gar kein Bild' => fn () => UploadedFile::fake()->createWithContent('foto.jpg', '<?php echo 1;'),
    'anderes Format' => fn () => UploadedFile::fake()->image('foto.png'),
    'nur der Anfang der Datei' => fn () => UploadedFile::fake()->createWithContent('foto.jpg', substr(UploadedFile::fake()->image('foto.jpg', 800, 600)->getContent(), 0, 400)),
    'über 5 MB' => fn () => UploadedFile::fake()->image('foto.jpg')->size(5121),
    'über 4096 Bildpunkte breit' => fn () => UploadedFile::fake()->image('foto.jpg', 4097, 10),
]);

it('zeigt die neuesten Einträge zuerst', function () {
    [$older, $newer] = LogbookEntry::factory()->count(2)->create()->all();

    $this->actingAs(User::factory()->create())->get('/logbook')->assertInertia(fn (Assert $page) => $page
        ->component('logbook/index')
        ->where('entries.data.0.id', $newer->id)
        ->where('entries.data.1.id', $older->id));
});

it('zeigt zu jedem Eintrag Fotos, Text, Herzen und Kommentare', function () {
    [$anna, $berta] = User::factory()->count(2)->sequence(['name' => 'Anna'], ['name' => 'Berta'])->create()->all();
    $entry = LogbookEntry::factory()->for($anna)->create(['text' => 'Endlich Schnee!']);
    $photos = LogbookPhoto::factory()->for($entry, 'entry')->count(2)->create();
    LogbookLike::factory()->for($entry, 'entry')->for($berta)->create();
    $comments = LogbookComment::factory()->for($entry, 'entry')->for($berta)
        ->count(2)->sequence(['kommentar' => 'Wie schön!'], ['kommentar' => 'Bis bald!'])->create();

    $this->actingAs($anna)->get('/logbook')->assertInertia(fn (Assert $page) => $page
        ->has('entries.data', 1)
        ->has('entries.data.0', fn (Assert $page) => $page
            ->where('id', $entry->id)
            ->where('text', 'Endlich Schnee!')
            ->where('created_at', $entry->created_at->toJSON())
            ->where('user', ['id' => $anna->id, 'name' => 'Anna'])
            ->where('photos', $photos->map->only(['id', 'width', 'height'])->all())
            ->where('likes', [['id' => $berta->id, 'name' => 'Berta']])
            ->where('comments.0.kommentar', 'Wie schön!')
            ->where('comments.0.user', ['id' => $berta->id, 'name' => 'Berta'])
            ->where('comments.1.id', $comments[1]->id)
            ->etc()));
});

it('lädt ältere Einträge nach, ohne einen zu wiederholen oder auszulassen', function () {
    $ids = LogbookEntry::factory()->count(15)->create()->modelKeys();

    $first = $this->actingAs(User::factory()->create())->get('/logbook');
    LogbookEntry::factory()->create(); // Während jemand liest, kommt ein neuer Eintrag dazu.
    $second = $this->get('/logbook?cursor='.$first->inertiaProps('entries.meta.next_cursor'));

    $loaded = [...$first->inertiaProps('entries.data'), ...$second->inertiaProps('entries.data')];
    expect(array_column($loaded, 'id'))->toBe(array_reverse($ids))
        ->and($second->inertiaProps('entries.meta.next_cursor'))->toBeNull();
});

it('liefert ein Foto in beiden Größen und lässt den Browser es behalten', function (string $size, int $width) {
    $user = User::factory()->create();
    $this->actingAs($user)->post('/logbook', ['photos' => [UploadedFile::fake()->image('foto.jpg', 1600, 1200)]]);
    $photo = LogbookPhoto::sole();

    $response = $this->get("/logbook/photos/{$photo->id}/{$size}");

    $response->assertOk()->assertHeader('Content-Type', 'image/jpeg');
    expect($response->headers->get('Cache-Control'))->toContain('private')->toContain('immutable')->toContain('max-age=31536000')
        ->and(getimagesizefromstring($response->streamedContent())[0])->toBe($width);
})->with([
    'groß' => ['large', 1600],
    'klein' => ['small', 640],
]);

it('gibt Fotos nicht an Besucher ohne Anmeldung heraus, auch nicht über die Adresse der Datei', function () {
    $this->actingAs(User::factory()->create())->post('/logbook', ['photos' => [UploadedFile::fake()->image('foto.jpg')]]);
    $photo = LogbookPhoto::sole();
    auth()->logout();

    $this->get("/logbook/photos/{$photo->id}/large")->assertRedirect('/login');
    $this->get("/storage/{$photo->path('large')}")->assertForbidden();
});

it('führt nach der Anmeldung zu Hüttagram, auch wenn die Seite zuletzt nur etwas nachladen wollte', function (string $url) {
    $photo = LogbookPhoto::factory()->create();
    $user = User::factory()->create();

    $this->get(strtr($url, ['{photo}' => $photo->id]))->assertRedirect('/login');

    $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/logbook');
})->with([
    'ein Foto' => '/logbook/photos/{photo}/large',
    'ältere Einträge' => '/logbook?cursor=abc',
]);

it('meldet bei einem Herz ohne Anmeldung, dass sie fehlt', function () {
    $entry = LogbookEntry::factory()->create();

    $this->putJson("/logbook/{$entry->id}/like")->assertUnauthorized();
});

it('kennt keine anderen Größen', function () {
    $photo = LogbookPhoto::factory()->create();

    $this->actingAs(User::factory()->create())->get("/logbook/photos/{$photo->id}/original")->assertNotFound();
});

it('zählt ein Herz pro Person und nimmt es auf Wunsch zurück', function () {
    $entry = LogbookEntry::factory()->create();
    $user = User::factory()->create(['name' => 'Anna']);
    $other = LogbookLike::factory()->for($entry, 'entry')->for(User::factory()->create(['name' => 'Berta']))->create();

    $this->actingAs($user)->putJson("/logbook/{$entry->id}/like")->assertOk();
    $this->putJson("/logbook/{$entry->id}/like")
        ->assertOk()
        ->assertJsonPath('data.id', $entry->id)
        ->assertJsonPath('data.likes', [['id' => $other->user_id, 'name' => 'Berta'], ['id' => $user->id, 'name' => 'Anna']]);

    $this->deleteJson("/logbook/{$entry->id}/like")
        ->assertOk()
        ->assertJsonPath('data.likes', [['id' => $other->user_id, 'name' => 'Berta']]);
});

it('fügt einen Kommentar hinzu und liefert den Eintrag im neuen Stand', function () {
    $comment = LogbookComment::factory()->create(['kommentar' => 'Wie schön!']);
    $user = User::factory()->create();

    $response = $this->actingAs($user)->postJson("/logbook/{$comment->logbook_entry_id}/comments", ['kommentar' => 'Bis bald!']);

    $response->assertOk()
        ->assertJsonPath('data.comments.0.kommentar', 'Wie schön!')
        ->assertJsonPath('data.comments.1.kommentar', 'Bis bald!')
        ->assertJsonPath('data.comments.1.user', ['id' => $user->id, 'name' => $user->name]);
});

it('lehnt leere und zu lange Kommentare ab', function (string $text, string $message) {
    $entry = LogbookEntry::factory()->create();

    $this->actingAs(User::factory()->create())
        ->postJson("/logbook/{$entry->id}/comments", ['kommentar' => $text])
        ->assertJsonValidationErrors(['kommentar' => $message]);

    expect(LogbookComment::count())->toBe(0);
})->with([
    'leer' => ['  ', 'Der Kommentar ist erforderlich.'],
    'zu lang' => [str_repeat('a', 1001), 'Der Kommentar darf maximal 1000 Zeichen lang sein.'],
]);

it('lässt Kommentare nur von ihrem Verfasser und von Administratoren löschen', function (Closure $user, bool $allowed) {
    $comment = LogbookComment::factory()->create();
    LogbookComment::factory()->for($comment->entry, 'entry')->create();
    $this->actingAs($user($comment));

    $this->get('/logbook')->assertInertia(fn (Assert $page) => $page->where('entries.data.0.comments.0.can_delete', $allowed));
    $response = $this->deleteJson("/logbook/comments/{$comment->id}");

    $allowed ? $response->assertOk()->assertJsonCount(1, 'data.comments') : $response->assertForbidden();
    expect($comment->fresh() === null)->toBe($allowed);
})->with([
    'Verfasser' => [fn (LogbookComment $comment) => $comment->user, true],
    'Administrator' => [fn () => User::factory()->admin()->create(), true],
    'wer den Eintrag geteilt hat' => [fn (LogbookComment $comment) => $comment->entry->user, false],
    'andere' => [fn () => User::factory()->create(), false],
]);

it('lässt Einträge nur von ihrem Verfasser und von Administratoren löschen', function (Closure $user, bool $allowed) {
    $entry = LogbookEntry::factory()->create();
    $this->actingAs($user($entry));

    $this->get('/logbook')->assertInertia(fn (Assert $page) => $page->where('entries.data.0.can_delete', $allowed));
    $response = $this->deleteJson("/logbook/{$entry->id}");

    $allowed ? $response->assertNoContent() : $response->assertForbidden();
    expect($entry->fresh() === null)->toBe($allowed);
})->with([
    'Verfasser' => [fn (LogbookEntry $entry) => $entry->user, true],
    'Administrator' => [fn () => User::factory()->admin()->create(), true],
    'andere' => [fn () => User::factory()->create(), false],
]);

it('löscht mit einem Eintrag auch seine Fotos, Herzen und Kommentare, aber keine anderen', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->post('/logbook', ['photos' => [UploadedFile::fake()->image('a.jpg'), UploadedFile::fake()->image('b.jpg')]]);
    $this->post('/logbook', ['photos' => [UploadedFile::fake()->image('c.jpg')]]);
    [$deleted, $kept] = LogbookEntry::all()->all();
    LogbookComment::factory()->for($deleted, 'entry')->create();
    LogbookLike::factory()->for($deleted, 'entry')->create();

    $this->deleteJson("/logbook/{$deleted->id}")->assertNoContent();

    $photo = $kept->photos->sole();
    expect(Storage::disk('local')->allFiles())->toEqualCanonicalizing([$photo->path('large'), $photo->path('small')])
        ->and(LogbookPhoto::sole()->is($photo))->toBeTrue()
        ->and(LogbookComment::count())->toBe(0)
        ->and(LogbookLike::count())->toBe(0);
});

it('löscht mit einem Konto auch die Dateien seiner Fotos', function (Closure $delete) {
    $user = User::factory()->create();
    $this->actingAs($user)->post('/logbook', ['photos' => [UploadedFile::fake()->image('foto.jpg')]]);
    expect(Storage::disk('local')->allFiles())->toHaveCount(2);

    $delete($this, $user);

    expect($user->fresh())->toBeNull()
        ->and(LogbookEntry::count())->toBe(0)
        ->and(Storage::disk('local')->allFiles())->toBe([]);
})->with([
    'selbst' => fn (TestCase $test, User $user) => $test->delete('/settings/profile', ['password' => 'password']),
    'durch einen Administrator' => fn (TestCase $test, User $user) => $test->actingAs(User::factory()->admin()->create())->delete("/admin/users/{$user->id}"),
]);
