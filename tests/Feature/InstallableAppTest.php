<?php

it('beschreibt die App für den Startbildschirm unter ihrem eingestellten Namen', function () {
    config(['app.name' => 'Berghütte']);

    $this->get('/manifest.json')
        ->assertOk()
        ->assertCookieMissing(config('session.cookie'))
        ->assertJson([
            'name' => 'Berghütte',
            'short_name' => 'Berghütte',
            'start_url' => '/dashboard',
            'display' => 'standalone',
        ]);
});

it('behält die Kennung der alten App, damit sie auf den Handys ersetzt und nicht verdoppelt wird', function () {
    $this->get('/manifest.json')->assertJsonPath('id', '/login');
});

it('hat jedes Symbol in der angegebenen Größe', function () {
    $icons = $this->get('/manifest.json')->json('icons');

    $actual = array_map(fn (array $icon): string => implode('x', array_slice(getimagesize(public_path(parse_url($icon['src'], PHP_URL_PATH))), 0, 2)), $icons);

    expect($actual)->toBe(array_column($icons, 'sizes'))->toContain('192x192', '512x512');
});

it('meldet den Service Worker nur im echten Betrieb an', function (string $environment, bool $registered) {
    $this->withoutVite();
    $this->app->detectEnvironment(fn (): string => $environment);

    $page = $this->get('/login')->assertOk()->assertSee('<link rel="manifest" href="/manifest.json">', false);

    expect(str_contains($page->content(), "register('/sw.js')"))->toBe($registered);
})->with([
    'echter Betrieb' => ['production', true],
    'Entwicklung' => ['local', false],
]);
