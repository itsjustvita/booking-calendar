<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class ManifestController extends Controller
{
    /**
     * Describe the app, so that phones can put it on the home screen under its own name.
     */
    public function __invoke(): JsonResponse
    {
        return response()->json([
            // Unter dieser Kennung haben Handys die alte App installiert. So wird sie ersetzt und nicht verdoppelt.
            'id' => '/login',
            'name' => config('app.name'),
            'short_name' => config('app.name'),
            'lang' => 'de',
            'start_url' => '/dashboard',
            'scope' => '/',
            'display' => 'standalone',
            'theme_color' => '#1f2f2b',
            'background_color' => '#1f2f2b',
            // Die Zahl steigt mit jedem neuen Logo, daran merken es Handys. Sie steht auch in app.blade.php.
            'icons' => [
                ['src' => '/icon-192.png?v=3', 'sizes' => '192x192', 'type' => 'image/png'],
                ['src' => '/icon-512.png?v=3', 'sizes' => '512x512', 'type' => 'image/png'],
                ['src' => '/icon-maskable-512.png?v=3', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable'],
            ],
        ]);
    }
}
