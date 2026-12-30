<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ShowsBookingCalendar;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\Todo;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    use ShowsBookingCalendar;

    public function index(Request $request): Response
    {
        $month = $this->requestedMonth($request);
        $bookings = $this->bookingsTouching($month, $month->copy()->endOfMonth());
        $todayBookings = $this->bookingsTouching(today(), today());
        $nextBooking = Booking::with('user.category')
            ->whereDate('start_datum', '>', today())
            ->orderBy('start_datum')
            ->first();

        $weatherLocation = Cache::get('weather_location', config('cabin.weather_location'));

        return Inertia::render('dashboard', [
            'month' => $this->calendarMonth($month, $bookings),
            'bookings' => BookingResource::collection($bookings)->resolve(),
            'bookedStays' => $this->bookedStays(),
            'todayBookings' => BookingResource::collection($todayBookings)->resolve(),
            'nextBooking' => $nextBooking ? BookingResource::make($nextBooking)->resolve() : null,
            'upcoming' => BookingResource::collection($this->getUpcomingBookings())->resolve(),
            'statistics' => $this->getStatistics($month, $bookings),
            'todoStats' => $this->getTodoStats(),
            'weatherLocation' => $weatherLocation,
            'weatherData' => $this->getWeather($weatherLocation),
        ]);
    }

    /**
     * Get the first day of the requested month, or of the current one if the values are not usable.
     */
    private function requestedMonth(Request $request): Carbon
    {
        $month = $request->integer('month');

        return Carbon::create($this->requestedYear($request), $month >= 1 && $month <= 12 ? $month : today()->month);
    }

    /**
     * Get statistics for the shown month and the arrivals of the next 30 days
     *
     * @param  Collection<int, Booking>  $bookings
     * @return array{bookings: int, nights: int, occupancy: int, upcoming: int}
     */
    private function getStatistics(Carbon $month, Collection $bookings): array
    {
        $nights = $this->nightsInMonth($month, $bookings);

        return [
            'bookings' => $bookings->filter(fn (Booking $booking): bool => $booking->nightsBetween($month, $month->copy()->addMonth()) > 0)->count(),
            'nights' => $nights,
            'occupancy' => min(100, (int) round($nights / $month->daysInMonth * 100)),
            'upcoming' => Booking::query()->upcoming()->whereDate('start_datum', '<=', today()->addDays(30))->count(),
        ];
    }

    /**
     * Get the next arrivals, including today
     *
     * @return Collection<int, Booking>
     */
    private function getUpcomingBookings(): Collection
    {
        return Booking::with('user.category')
            ->upcoming()
            ->orderBy('start_datum')
            ->limit(5)
            ->get();
    }

    /**
     * @return array{total: int, open: int, completed: int, overdue: int}
     */
    private function getTodoStats(): array
    {
        return [
            'total' => Todo::count(),
            'open' => Todo::offen()->count(),
            'completed' => Todo::erledigt()->count(),
            'overdue' => Todo::offen()->whereDate('faelligkeitsdatum', '<', today())->count(),
        ];
    }

    /**
     * Get the weather, refreshed every 30 minutes. After a failure the service is left alone for five minutes.
     *
     * @param  array{city: string, country: string, coordinates: array{lat: float, lon: float}}  $location
     * @return array<string, mixed>|null
     */
    private function getWeather(array $location): ?array
    {
        $key = 'weather:'.$location['coordinates']['lat'].':'.$location['coordinates']['lon'];
        $weather = Cache::get($key);

        if ($weather === null) {
            $weather = $this->fetchWeather($location) ?? false;
            Cache::put($key, $weather, now()->addMinutes($weather ? 30 : 5));
        }

        return $weather ?: null;
    }

    /**
     * Fetch the weather from Open-Meteo (kein API-Key erforderlich)
     *
     * @param  array{city: string, country: string, coordinates: array{lat: float, lon: float}}  $location
     * @return array<string, mixed>|null
     */
    private function fetchWeather(array $location): ?array
    {
        try {
            $response = Http::timeout(5)->retry(2, 200)->get('https://api.open-meteo.com/v1/forecast', [
                'latitude' => $location['coordinates']['lat'],
                'longitude' => $location['coordinates']['lon'],
                'current' => 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
                'daily' => 'weather_code,temperature_2m_max,temperature_2m_min',
                'timezone' => 'auto',
            ]);

            $current = $response->json('current');
            $daily = $response->json('daily');
            if (! $current || ! $daily) {
                return null;
            }

            // Forecast: nächste 3 Tage ab morgen
            $dates = $daily['time'] ?? [];
            $codes = $daily['weather_code'] ?? [];
            $tmax = $daily['temperature_2m_max'] ?? [];
            $forecast = [];
            for ($i = 1; $i <= 3; $i++) {
                if (! isset($dates[$i])) {
                    break;
                }
                $date = Carbon::parse($dates[$i]);
                $forecast[] = [
                    'date' => $date->format('Y-m-d'),
                    'dayName' => $date->locale('de')->shortDayName,
                    'temperature' => isset($tmax[$i]) ? (int) round($tmax[$i]) : null,
                    'description' => isset($codes[$i]) ? self::mapWeatherCodeToGerman($codes[$i]) : '',
                ];
            }

            return [
                'temperature' => isset($current['temperature_2m']) ? (int) round($current['temperature_2m']) : null,
                'description' => isset($current['weather_code']) ? self::mapWeatherCodeToGerman($current['weather_code']) : '',
                'humidity' => isset($current['relative_humidity_2m']) ? (int) $current['relative_humidity_2m'] : null,
                'windSpeed' => isset($current['wind_speed_10m']) ? (int) round($current['wind_speed_10m']) : null,
                'location' => $location['city'].', '.$location['country'],
                'forecast' => $forecast,
            ];
        } catch (\Throwable $e) {
            Log::warning('Wetterdaten konnten nicht geladen werden', ['error' => $e->getMessage()]);

            return null;
        }
    }

    private static function mapWeatherCodeToGerman(int $code): string
    {
        $map = [
            0 => 'Klar',
            1 => 'Überwiegend klar',
            2 => 'Teilweise bewölkt',
            3 => 'Bewölkt',
            45 => 'Nebel',
            48 => 'Reifiger Nebel',
            51 => 'Leichter Nieselregen',
            53 => 'Mäßiger Nieselregen',
            55 => 'Starker Nieselregen',
            56 => 'Leichter gefrierender Nieselregen',
            57 => 'Starker gefrierender Nieselregen',
            61 => 'Leichter Regen',
            63 => 'Mäßiger Regen',
            65 => 'Starker Regen',
            66 => 'Leichter gefrierender Regen',
            67 => 'Starker gefrierender Regen',
            71 => 'Leichter Schneefall',
            73 => 'Mäßiger Schneefall',
            75 => 'Starker Schneefall',
            77 => 'Schneekörner',
            80 => 'Leichte Regenschauer',
            81 => 'Mäßige Regenschauer',
            82 => 'Heftige Regenschauer',
            85 => 'Leichte Schneeschauer',
            86 => 'Starke Schneeschauer',
            95 => 'Gewitter',
            96 => 'Gewitter mit leichtem Hagel',
            99 => 'Gewitter mit starkem Hagel',
        ];

        return $map[$code] ?? 'Unbekannt';
    }
}
