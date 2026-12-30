import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { bookingColor } from '@/lib/bookings';
import { formatShortDay } from '@/lib/dates';
import { type Booking, type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Home } from 'lucide-react';

interface TodayCardProps {
    /** The bookings that touch today, the departing one first. */
    bookings: Booking[];
    nextBooking: Booking | null;
    onOpen: (booking: Booking) => void;
}

export function TodayCard({ bookings, nextBooking, onOpen }: TodayCardProps) {
    const { today, stayTimes } = usePage<SharedData>().props;
    const isFreeTonight = bookings.every((booking) => booking.end_datum === today);

    const roleOf = (booking: Booking): string => {
        if (booking.end_datum === today) {
            return `Abreise bis ${stayTimes.departureUntil} Uhr`;
        }

        const until = `bleibt bis ${formatShortDay(booking.end_datum)}`;

        return booking.start_datum === today ? `Anreise ab ${stayTimes.arrivalFrom} Uhr, ${until}` : `Zu Gast, ${until}`;
    };

    return (
        <Card className="glass-card gap-4">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Home className="size-4" />
                    Heute in der Hütte
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {bookings.length > 0 && (
                    <ul className="flex flex-col gap-2">
                        {bookings.map((booking) => (
                            <GuestRow key={booking.id} booking={booking} text={roleOf(booking)} onOpen={onOpen} />
                        ))}
                    </ul>
                )}

                {isFreeTonight && <p className="text-sm">{bookings.length > 0 ? 'Danach ist die Hütte frei.' : 'Heute ist die Hütte frei.'}</p>}

                <div className="flex flex-col gap-2 border-t border-white/20 pt-4">
                    <h3 className="text-sm text-white/80">Nächste Anreise</h3>
                    {nextBooking ? (
                        <ul>
                            <GuestRow
                                booking={nextBooking}
                                text={`${formatShortDay(nextBooking.start_datum)} bis ${formatShortDay(nextBooking.end_datum)}`}
                                onOpen={onOpen}
                            />
                        </ul>
                    ) : (
                        <p className="text-sm">Keine weitere Buchung eingetragen.</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function GuestRow({ booking, text, onOpen }: { booking: Booking; text: string; onOpen: (booking: Booking) => void }) {
    return (
        <li>
            <button
                type="button"
                onClick={() => onOpen(booking)}
                className="flex w-full items-start gap-3 rounded-md p-2 text-left hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
                <span className="mt-1 size-3 shrink-0 rounded-full" style={{ backgroundColor: bookingColor(booking) }} />
                <span className="flex min-w-0 flex-col">
                    <span className="font-semibold break-words">{booking.user.name}</span>
                    <span className="text-sm text-white/80">{text}</span>
                </span>
            </button>
        </li>
    );
}
