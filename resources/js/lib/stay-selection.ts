import { addDays } from '@/lib/dates';
import { type BookedStay, type CalendarDay } from '@/types';

export type Half = 'morning' | 'afternoon';

export type DayAction =
    | { action: 'begin'; arrival: string }
    | { action: 'cancel' }
    | { action: 'book'; arrival: string; departure: string }
    | { action: 'show'; date: string };

interface Selection {
    arrival: string | null;
    today: string;
    bookedStays: BookedStay[];
}

/**
 * Guests leave in the morning and arrive in the afternoon, so a stay can last until the arrival day of the next one.
 */
export function latestDeparture(arrival: string, bookedStays: BookedStay[]): string | null {
    return bookedStays.find((stay) => stay.start_datum >= arrival)?.start_datum ?? null;
}

export function canDepartOn(date: string, { arrival, bookedStays }: Pick<Selection, 'arrival' | 'bookedStays'>): boolean {
    if (arrival === null || date <= arrival) {
        return false;
    }

    const latest = latestDeparture(arrival, bookedStays);

    return latest === null || date <= latest;
}

/**
 * Decide what choosing a day means. The half is only known for a precise pointer. Without it, a partly booked day is
 * shown, and the free half is offered there.
 */
export function pickDay(day: CalendarDay, half: Half | null, selection: Selection): DayAction | null {
    if (day.date === selection.arrival) {
        return { action: 'cancel' };
    }

    if (selection.arrival !== null && canDepartOn(day.date, selection)) {
        return { action: 'book', arrival: selection.arrival, departure: day.date };
    }

    const isBooked = day.morning !== null || day.afternoon !== null;
    const isPast = day.date < selection.today;

    if (isBooked && (isPast || half === null || day[half] !== null)) {
        return { action: 'show', date: day.date };
    }

    if (isPast) {
        return null;
    }

    if (day.afternoon === null) {
        return { action: 'begin', arrival: day.date };
    }

    // Only the morning is free, so somebody else arrives on this day and it can only be a departure day.
    return day.date > selection.today ? { action: 'book', arrival: addDays(day.date, -1), departure: day.date } : { action: 'show', date: day.date };
}
