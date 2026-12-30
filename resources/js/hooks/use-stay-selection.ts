import { type BookingDialogState } from '@/hooks/use-booking-dialog';
import { canDepartOn, latestDeparture, pickDay, type Half } from '@/lib/stay-selection';
import { type BookedStay, type CalendarDay, type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { useState } from 'react';

export interface StaySelection {
    today: string;
    arrival: string | null;
    /** The day the pointer or the focus is on, if the stay can end there. */
    departure: string | null;
    latestDeparture: string | null;
    canDepartOn: (date: string) => boolean;
    begin: (arrival: string) => void;
    cancel: () => void;
    aimAt: (date: string) => void;
    pick: (day: CalendarDay, half: Half | null) => void;
}

/**
 * Choose a stay in the calendar: first the arrival day, then the departure day. The choice survives a change of the month.
 */
export function useStaySelection(bookedStays: BookedStay[], dialog: BookingDialogState): StaySelection {
    const { today } = usePage<SharedData>().props;
    const [arrival, setArrival] = useState<string | null>(null);
    const [target, setTarget] = useState<string | null>(null);
    const selection = { arrival, today, bookedStays };

    const begin = (arrival: string) => {
        setArrival(arrival);
        setTarget(null);
    };

    const cancel = () => {
        setArrival(null);
        setTarget(null);
    };

    const pick = (day: CalendarDay, half: Half | null) => {
        const picked = pickDay(day, half, selection);

        switch (picked?.action) {
            case 'begin':
                return begin(picked.arrival);
            case 'cancel':
                return cancel();
            case 'book':
                cancel();
                return dialog.show({ name: 'create', arrival: picked.arrival, departure: picked.departure });
            case 'show':
                return dialog.show({ name: 'day', date: picked.date });
        }
    };

    return {
        today,
        arrival,
        departure: target !== null && canDepartOn(target, selection) ? target : null,
        latestDeparture: arrival === null ? null : latestDeparture(arrival, bookedStays),
        canDepartOn: (date) => canDepartOn(date, selection),
        begin,
        cancel,
        aimAt: (date) => {
            if (arrival !== null) {
                setTarget(date);
            }
        },
        pick,
    };
}
