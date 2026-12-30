<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class AdminSettingsController extends Controller
{
    /**
     * Show the admin settings page.
     */
    public function edit(): Response
    {
        return Inertia::render('settings/admin', [
            'weatherLocation' => Cache::get('weather_location', config('cabin.weather_location')),
        ]);
    }

    /**
     * Update the weather location settings.
     */
    public function updateWeatherLocation(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'city' => ['required', 'string', 'max:100'],
            'country' => ['required', 'string', 'max:100'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lon' => ['required', 'numeric', 'between:-180,180'],
        ], [
            'city.required' => 'Die Stadt ist erforderlich.',
            'city.max' => 'Der Stadtname darf nicht länger als 100 Zeichen sein.',
            'country.required' => 'Das Land ist erforderlich.',
            'country.max' => 'Der Ländername darf nicht länger als 100 Zeichen sein.',
            'lat.required' => 'Der Breitengrad ist erforderlich.',
            'lat.numeric' => 'Der Breitengrad muss eine Zahl sein.',
            'lat.between' => 'Der Breitengrad muss zwischen -90 und 90 liegen.',
            'lon.required' => 'Der Längengrad ist erforderlich.',
            'lon.numeric' => 'Der Längengrad muss eine Zahl sein.',
            'lon.between' => 'Der Längengrad muss zwischen -180 und 180 liegen.',
        ]);

        $weatherLocation = [
            'city' => $validated['city'],
            'country' => $validated['country'],
            'coordinates' => [
                'lat' => $validated['lat'],
                'lon' => $validated['lon'],
            ],
        ];

        Cache::forever('weather_location', $weatherLocation);

        return to_route('admin.settings.edit')->with('success', 'Wetterstandort erfolgreich aktualisiert.');
    }
}
