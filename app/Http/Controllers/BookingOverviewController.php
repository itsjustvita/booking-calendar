<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ShowsBookingCalendar;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class BookingOverviewController extends Controller
{
    use ShowsBookingCalendar;

    /**
     * Display the booking overview with chronological table for the year
     */
    public function index(Request $request): Response
    {
        $year = $this->requestedYear($request);
        $bookings = $this->bookingsTouching(Carbon::create($year), Carbon::create($year, 12, 31));

        return Inertia::render('booking-overview', [
            'bookings' => BookingResource::collection($bookings)->resolve(),
            'statistics' => [
                'total_bookings' => $bookings->count(),
                'confirmed_bookings' => $bookings->filter->isGebucht()->count(),
                'reserved_bookings' => $bookings->filter->isReserviert()->count(),
                'total_nights' => $this->nightsInYear($year, $bookings),
                'average_stay' => round($bookings->avg('nights') ?? 0, 1),
                'busiest_month' => $this->busiestMonth($year, $bookings),
            ],
            'year' => $year,
            'availableYears' => $this->availableYears($year),
        ]);
    }

    /**
     * Get all years with bookings and the selected year, latest first.
     *
     * @return list<int>
     */
    private function availableYears(int $selectedYear): array
    {
        return Booking::query()
            ->get(['start_datum', 'end_datum'])
            ->flatMap(fn (Booking $booking): array => [$booking->start_datum->year, $booking->end_datum->year])
            ->push($selectedYear)
            ->unique()
            ->sortDesc()
            ->values()
            ->all();
    }
}
