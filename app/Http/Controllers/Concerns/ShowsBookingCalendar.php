<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Booking;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

trait ShowsBookingCalendar
{
    /**
     * Get the requested year, or the current one if the value is not usable.
     */
    protected function requestedYear(Request $request): int
    {
        $year = $request->integer('year');

        return $year >= 2000 && $year <= 2100 ? $year : today()->year;
    }

    /**
     * Get all bookings that touch the given days, in chronological order.
     *
     * @return Collection<int, Booking>
     */
    protected function bookingsTouching(Carbon $firstDay, Carbon $lastDay): Collection
    {
        return Booking::with('user.category')
            ->touching($firstDay, $lastDay)
            ->orderBy('start_datum')
            ->get();
    }

    /**
     * Get the calendar of one month. Each day names the booking that occupies its morning and its afternoon,
     * so a turnover day carries the departing and the arriving booking.
     *
     * @param  Collection<int, Booking>  $bookings
     * @return array{year: int, month: int, name: string, days: list<array{date: string, morning: int|null, afternoon: int|null}>}
     */
    protected function calendarMonth(Carbon $month, Collection $bookings): array
    {
        $days = [];

        for ($day = $month->copy(); $day->isSameMonth($month); $day = $day->copy()->addDay()) {
            $days[] = [
                'date' => $day->toDateString(),
                'morning' => $bookings->first(fn (Booking $booking): bool => $booking->occupiesMorningOf($day))?->id,
                'afternoon' => $bookings->first(fn (Booking $booking): bool => $booking->occupiesAfternoonOf($day))?->id,
            ];
        }

        return [
            'year' => $month->year,
            'month' => $month->month,
            'name' => $month->locale('de')->monthName,
            'days' => $days,
        ];
    }

    /**
     * Count the booked nights of a month.
     *
     * @param  Collection<int, Booking>  $bookings
     */
    protected function nightsInMonth(Carbon $month, Collection $bookings): int
    {
        return $bookings->sum(fn (Booking $booking): int => $booking->nightsBetween($month, $month->copy()->addMonth()));
    }

    /**
     * Count the booked nights of a year.
     *
     * @param  Collection<int, Booking>  $bookings
     */
    protected function nightsInYear(int $year, Collection $bookings): int
    {
        return $bookings->sum(fn (Booking $booking): int => $booking->nightsBetween(Carbon::create($year), Carbon::create($year + 1)));
    }

    /**
     * Get the month with the most booked nights.
     *
     * @param  Collection<int, Booking>  $bookings
     * @return array{name: string, nights: int}|null
     */
    protected function busiestMonth(int $year, Collection $bookings): ?array
    {
        $busiest = collect(range(1, 12))
            ->map(fn (int $month): Carbon => Carbon::create($year, $month))
            ->map(fn (Carbon $month): array => [
                'name' => $month->locale('de')->monthName,
                'nights' => $this->nightsInMonth($month, $bookings),
            ])
            ->sortByDesc('nights')
            ->first();

        return $busiest['nights'] > 0 ? $busiest : null;
    }

    /**
     * Get the occupied periods from today on, so that the calendar can limit a selection to free days.
     *
     * @return list<array{start_datum: string, end_datum: string}>
     */
    protected function bookedStays(): array
    {
        return Booking::query()
            ->whereDate('end_datum', '>', today())
            ->orderBy('start_datum')
            ->get(['start_datum', 'end_datum'])
            ->map(fn (Booking $booking): array => [
                'start_datum' => $booking->start_datum->toDateString(),
                'end_datum' => $booking->end_datum->toDateString(),
            ])
            ->all();
    }
}
