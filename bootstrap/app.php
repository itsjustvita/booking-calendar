<?php

use App\Http\Middleware\AdminMiddleware;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        // Auf dem Server erreicht nur der vorgeschaltete nginx die App. X-Forwarded-Host kann vom Besucher stammen und zählt deshalb nicht.
        $middleware->trustProxies(at: '*', headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);

        // Ein neues Passwort beendet alle anderen Anmeldungen des Kontos.
        $middleware->authenticateSessions();

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            EnsureUserIsActive::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'admin' => AdminMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Nach der Anmeldung geht es zu Hüttagram und nicht zu dem, was die Seite zuletzt nachladen wollte: ein Foto oder ältere Einträge.
        $exceptions->render(fn (AuthenticationException $exception, Request $request): ?RedirectResponse => $request->routeIs('logbook.*') && ! $request->expectsJson()
            ? redirect()->setIntendedUrl(route('logbook.index'))->route('login')
            : null);

        // Ein Recht kann wegfallen, während die Seite noch offen ist. Dann hilft der aktuelle Stand mehr als eine Fehlerseite.
        $exceptions->render(function (HttpException $exception, Request $request): ?RedirectResponse {
            if ($exception->getStatusCode() !== 403 || ! $request->inertia()) {
                return null;
            }

            return $request->isMethod('GET')
                ? to_route('dashboard')->with('error', 'Diese Seite ist nur für Administratoren.')
                : back()->with('error', 'Das ist nicht mehr möglich. Sie sehen jetzt den aktuellen Stand.');
        });
    })->create();
