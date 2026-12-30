<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ShowsBookingCalendar;
use App\Http\Resources\BookingResource;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class YearCalendarController extends Controller
{
    use ShowsBookingCalendar;

    /**
     * Display the year calendar with all 12 months
     */
    public function index(Request $request): Response
    {
        $year = $this->requestedYear($request);
        $bookings = $this->bookingsTouching(Carbon::create($year), Carbon::create($year, 12, 31));

        return Inertia::render('year-calendar', [
            'year' => $year,
            'months' => collect(range(1, 12))
                ->map(fn (int $month): array => $this->calendarMonth(Carbon::create($year, $month), $bookings)),
            'bookings' => BookingResource::collection($bookings)->resolve(),
            'bookedStays' => $this->bookedStays(),
            'statistics' => [
                'bookings' => $bookings->count(),
                'nights' => $this->nightsInYear($year, $bookings),
                'busiest_month' => $this->busiestMonth($year, $bookings),
            ],
        ]);
    }
}
