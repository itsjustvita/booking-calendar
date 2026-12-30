import { bookingColor, COLOR_WITHOUT_CATEGORY, dayBackground, type HalfFill } from '@/lib/bookings';
import { cn } from '@/lib/utils';
import { type Booking } from '@/types';

const LEAVING: HalfFill = { color: COLOR_WITHOUT_CATEGORY, stay: 1 };
const ARRIVING: HalfFill = { color: COLOR_WITHOUT_CATEGORY, stay: 2 };

/**
 * How to book in the calendar and how to read it: the shape tells whether guests arrive, stay or leave, the color tells
 * their category.
 */
export function CalendarLegend({ bookings, className }: { bookings: Booking[]; className?: string }) {
    const categories = new Map(bookings.map((booking) => [booking.user.category?.name ?? 'Ohne Kategorie', bookingColor(booking)]));
    const hasCategories = bookings.some((booking) => booking.user.category);

    return (
        <div className={cn('flex flex-col gap-3 text-xs text-white/80', className)}>
            <p className="text-sm">Zum Buchen erst den Anreisetag und dann den Abreisetag wählen.</p>

            <ul className="flex flex-wrap gap-x-5 gap-y-2">
                <LegendDay label="Anreise" background={dayBackground(null, ARRIVING)} />
                <LegendDay label="Belegt" background={dayBackground(LEAVING, LEAVING)} />
                <LegendDay label="Abreise" background={dayBackground(LEAVING, null)} />
                <LegendDay label="Wechseltag" background={dayBackground(LEAVING, ARRIVING)} />
            </ul>

            {hasCategories && (
                <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Farben der Kategorien">
                    {[...categories].map(([name, color]) => (
                        <li key={name} className="flex items-center gap-2">
                            <span className="size-3 rounded-full" style={{ backgroundColor: color }} />
                            {name}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function LegendDay({ label, background }: { label: string; background?: string }) {
    return (
        <li className="flex items-center gap-2">
            <span className="size-5 border border-white/30" style={{ backgroundImage: background }} />
            {label}
        </li>
    );
}
