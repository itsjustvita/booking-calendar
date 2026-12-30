const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calendar days are strings in the form YYYY-MM-DD. They are calculated in UTC, so that no time zone can shift them.
 */
function toDate(day: string): Date {
    return new Date(`${day}T00:00:00Z`);
}

export function isDay(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toDate(value).getTime());
}

export function addDays(day: string, days: number): string {
    return new Date(toDate(day).getTime() + days * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);
}

export function nightsBetween(arrival: string, departure: string): number {
    return Math.round((toDate(departure).getTime() - toDate(arrival).getTime()) / MILLISECONDS_PER_DAY);
}

/** Monday is 0, Sunday is 6. */
export function weekdayIndex(day: string): number {
    return (toDate(day).getUTCDay() + 6) % 7;
}

/** Freitag, 5. Februar 2027 */
export function formatLongDay(day: string): string {
    return toDate(day).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Fr., 5. Februar */
export function formatShortDay(day: string): string {
    return toDate(day).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

/** 1 Nacht, 3 Nächte */
export function formatNights(nights: number): string {
    return `${nights} ${nights === 1 ? 'Nacht' : 'Nächte'}`;
}
