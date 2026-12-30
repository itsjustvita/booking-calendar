import { type Booking } from '@/types';

/** What fills one half of a calendar day. Two halves of the same stay form one area without a seam. */
export interface HalfFill {
    color: string;
    stay: number | 'selection';
}

/** Not one of the preset category colors, so guests without a category are not taken for a member of one. */
export const COLOR_WITHOUT_CATEGORY = '#7dd3fc';

export function bookingColor(booking: Booking): string {
    return booking.user.category?.color ?? COLOR_WITHOUT_CATEGORY;
}

/** Black or white, whichever is easier to read on the given category color. */
export function contrastColor(color: string): 'black' | 'white' {
    const [red, green, blue] = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));

    return (red * 299 + green * 587 + blue * 114) / 1000 > 150 ? 'black' : 'white';
}

/**
 * The upper left triangle is the morning (departure), the lower right one the afternoon (arrival). On a turnover day the
 * seam between them stays visible, even if both stays have the same color.
 */
export function dayBackground(morning: HalfFill | null, afternoon: HalfFill | null): string | undefined {
    if (!morning && !afternoon) {
        return undefined;
    }

    if (morning && morning.stay === afternoon?.stay) {
        return `linear-gradient(${morning.color}, ${morning.color})`;
    }

    const edge = morning && afternoon ? 1.5 : 0.5;
    const stops = [
        `${morning?.color ?? 'transparent'} calc(50% - ${edge}px)`,
        `transparent calc(50% - ${edge - 0.5}px) calc(50% + ${edge - 0.5}px)`,
        `${afternoon?.color ?? 'transparent'} calc(50% + ${edge}px)`,
    ];

    return `linear-gradient(to bottom right, ${stops.join(', ')})`;
}

export function describeDay(morning?: Booking, afternoon?: Booking): string {
    if (morning && morning.id === afternoon?.id) {
        return `Belegt: ${morning.user.name}`;
    }

    if (morning && afternoon) {
        return `Abreise: ${morning.user.name}, Anreise: ${afternoon.user.name}`;
    }

    if (morning) {
        return `Abreise: ${morning.user.name}, nachmittags frei`;
    }

    return afternoon ? `Vormittags frei, Anreise: ${afternoon.user.name}` : 'Frei';
}

export function bookingsById(bookings: Booking[]): Map<number, Booking> {
    return new Map(bookings.map((booking) => [booking.id, booking]));
}
