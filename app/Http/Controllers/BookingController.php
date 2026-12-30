<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBookingRequest;
use App\Http\Requests\UpdateBookingRequest;
use App\Models\Booking;
use App\Models\BookingStatus;
use Illuminate\Http\RedirectResponse;

class BookingController extends Controller
{
    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreBookingRequest $request): RedirectResponse
    {
        $request->user()->bookings()->create([
            ...$request->validated(),
            'status' => BookingStatus::RESERVIERT,
        ]);

        return redirect()->back()->with('success', 'Buchung erfolgreich erstellt!');
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateBookingRequest $request, Booking $booking): RedirectResponse
    {
        $booking->update($request->validated());

        return redirect()->back()->with('success', 'Buchung erfolgreich aktualisiert!');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Booking $booking): RedirectResponse
    {
        $this->authorize('delete', $booking);

        $booking->delete();

        return redirect()->back()->with('success', 'Buchung erfolgreich gelöscht!');
    }

    /**
     * Mark the booking as confirmed
     */
    public function confirm(Booking $booking): RedirectResponse
    {
        $this->authorize('confirm', $booking);

        $booking->update(['status' => BookingStatus::GEBUCHT]);

        return redirect()->back()->with('success', 'Buchung bestätigt.');
    }

    /**
     * Mark the booking as reserved again
     */
    public function reopen(Booking $booking): RedirectResponse
    {
        $this->authorize('confirm', $booking);

        $booking->update(['status' => BookingStatus::RESERVIERT]);

        return redirect()->back()->with('success', 'Bestätigung zurückgenommen.');
    }
}
