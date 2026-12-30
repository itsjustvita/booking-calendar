import { BookingStatusBadge } from '@/components/booking-status-badge';
import { CategoryBadge } from '@/components/category-badge';
import { Button } from '@/components/ui/button';
import { formatNights } from '@/lib/dates';
import { type Booking } from '@/types';
import { router } from '@inertiajs/react';
import { Check, Pencil, Trash2, Undo2 } from 'lucide-react';

interface BookingDetailsProps {
    booking: Booking;
    /** What the guests do on the shown day, for example "Abreise bis 10:00 Uhr". */
    role?: string;
    onEdit: () => void;
    onDelete: () => void;
}

export function BookingDetails({ booking, role, onEdit, onDelete }: BookingDetailsProps) {
    const isConfirmed = booking.status === 'gebucht';

    const toggleConfirmation = () => {
        router.patch(route(isConfirmed ? 'bookings.reopen' : 'bookings.confirm', booking.id), {}, { preserveScroll: true });
    };

    return (
        <article className="flex flex-col gap-4 rounded-lg border border-white/20 bg-white/5 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    {role && <p className="text-sm text-white/80">{role}</p>}
                    <h3 className="text-lg leading-snug font-semibold break-words">{booking.titel}</h3>
                </div>
                <BookingStatusBadge booking={booking} />
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-white/70">Zeitraum</dt>
                <dd>
                    {booking.period} ({formatNights(booking.nights)})
                </dd>
                <dt className="text-white/70">Gast</dt>
                <dd className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    {booking.user.name}
                    {booking.user.category && <CategoryBadge category={booking.user.category} />}
                    <a href={`mailto:${booking.user.email}`} className="break-all text-sky-200 underline-offset-4 hover:underline">
                        {booking.user.email}
                    </a>
                </dd>
                {booking.beschreibung && (
                    <>
                        <dt className="text-white/70">Beschreibung</dt>
                        <dd className="break-words whitespace-pre-line">{booking.beschreibung}</dd>
                    </>
                )}
            </dl>

            {(booking.can_edit || booking.can_delete || booking.can_confirm) && (
                <div className="flex flex-wrap gap-2">
                    {booking.can_confirm && (
                        <Button variant={isConfirmed ? 'glass' : 'light'} size="sm" onClick={toggleConfirmation}>
                            {isConfirmed ? <Undo2 /> : <Check />}
                            {isConfirmed ? 'Bestätigung zurücknehmen' : 'Bestätigen'}
                        </Button>
                    )}
                    {booking.can_edit && (
                        <Button variant="glass" size="sm" onClick={onEdit}>
                            <Pencil />
                            Bearbeiten
                        </Button>
                    )}
                    {booking.can_delete && (
                        <Button variant="glass" size="sm" onClick={onDelete} className="text-red-200">
                            <Trash2 />
                            Löschen
                        </Button>
                    )}
                </div>
            )}
        </article>
    );
}
