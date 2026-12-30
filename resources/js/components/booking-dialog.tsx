import { BookingDetails } from '@/components/booking-details';
import { BookingForm } from '@/components/booking-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type BookingDialogState } from '@/hooks/use-booking-dialog';
import { type StaySelection } from '@/hooks/use-stay-selection';
import { addDays, formatLongDay, formatNights } from '@/lib/dates';
import { type Booking, type CalendarDay, type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

interface BookingDialogProps {
    dialog: BookingDialogState;
    bookings: Map<number, Booking>;
    /** The days of the calendar on the page, if there is one. */
    days?: CalendarDay[];
    selection?: StaySelection;
}

/**
 * One dialog for everything that can be done with bookings. Its content changes, for example from the details to the form.
 */
export function BookingDialog({ dialog, bookings, days = [], selection }: BookingDialogProps) {
    const { view, isOpen, show, close } = dialog;
    const booking = useLast(view && 'id' in view ? bookings.get(view.id) : undefined);
    const day = view?.name === 'day' ? days.find(({ date }) => date === view.date) : undefined;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
            <DialogContent>
                {day && <DayView day={day} bookings={bookings} dialog={dialog} selection={selection} />}

                {view?.name === 'details' && booking && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Buchung</DialogTitle>
                            <DialogDescription className="sr-only">Einzelheiten der Buchung {booking.titel}</DialogDescription>
                        </DialogHeader>
                        <BookingDetails
                            booking={booking}
                            onEdit={() => show({ name: 'edit', id: booking.id })}
                            onDelete={() => show({ name: 'delete', id: booking.id })}
                        />
                    </>
                )}

                {view?.name === 'create' && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Neue Buchung</DialogTitle>
                            <DialogDescription className="sr-only">Titel und Zeitraum der neuen Buchung</DialogDescription>
                        </DialogHeader>
                        <BookingForm arrival={view.arrival} departure={view.departure} onClose={close} />
                    </>
                )}

                {view?.name === 'edit' && booking && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Buchung bearbeiten</DialogTitle>
                            <DialogDescription className="sr-only">Titel und Zeitraum der Buchung {booking.titel}</DialogDescription>
                        </DialogHeader>
                        <BookingForm booking={booking} onClose={close} />
                    </>
                )}

                {view?.name === 'delete' && booking && <DeleteView booking={booking} onClose={close} />}
            </DialogContent>
        </Dialog>
    );
}

interface DayViewProps {
    day: CalendarDay;
    bookings: Map<number, Booking>;
    dialog: BookingDialogState;
    selection?: StaySelection;
}

function DayView({ day, bookings, dialog, selection }: DayViewProps) {
    const { today, stayTimes } = usePage<SharedData>().props;
    const morning = day.morning === null ? undefined : bookings.get(day.morning);
    const afternoon = day.afternoon === null ? undefined : bookings.get(day.afternoon);
    const isStay = morning !== undefined && morning.id === afternoon?.id;

    const stays = isStay
        ? [{ booking: morning, role: undefined }]
        : [
              { booking: morning, role: `Abreise bis ${stayTimes.departureUntil} Uhr` },
              { booking: afternoon, role: `Anreise ab ${stayTimes.arrivalFrom} Uhr` },
          ];

    const canArrive = !afternoon && day.date >= today;
    const canDepart = !morning && day.date > today;

    return (
        <>
            <DialogHeader>
                <DialogTitle>{formatLongDay(day.date)}</DialogTitle>
                <DialogDescription>{summaryOf(morning, afternoon)}</DialogDescription>
            </DialogHeader>

            {stays.map(
                ({ booking, role }) =>
                    booking && (
                        <BookingDetails
                            key={booking.id}
                            booking={booking}
                            role={role}
                            onEdit={() => dialog.show({ name: 'edit', id: booking.id })}
                            onDelete={() => dialog.show({ name: 'delete', id: booking.id })}
                        />
                    ),
            )}

            {selection && (canArrive || canDepart) && (
                <DialogFooter>
                    {canDepart && (
                        <Button variant="light" onClick={() => dialog.show({ name: 'create', arrival: addDays(day.date, -1), departure: day.date })}>
                            Abreise an diesem Tag buchen
                        </Button>
                    )}
                    {canArrive && (
                        <Button
                            variant="light"
                            onClick={() => {
                                dialog.close();
                                selection.begin(day.date);
                            }}
                        >
                            Anreise an diesem Tag buchen
                        </Button>
                    )}
                </DialogFooter>
            )}
        </>
    );
}

function summaryOf(morning?: Booking, afternoon?: Booking): string {
    if (!morning && !afternoon) {
        return 'An diesem Tag ist die Hütte frei.';
    }

    if (morning && morning.id === afternoon?.id) {
        return 'Die Hütte ist den ganzen Tag belegt.';
    }

    if (morning && afternoon) {
        return 'Wechseltag: Am Vormittag reist jemand ab, am Nachmittag jemand an.';
    }

    return morning ? 'Abreisetag, ab dem Nachmittag ist die Hütte frei.' : 'Anreisetag, bis zum Vormittag ist die Hütte frei.';
}

function DeleteView({ booking, onClose }: { booking: Booking; onClose: () => void }) {
    const [processing, setProcessing] = useState(false);

    const destroy = () => {
        router.delete(route('bookings.destroy', booking.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: onClose,
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>Buchung löschen?</DialogTitle>
                <DialogDescription>
                    „{booking.titel}“ von {booking.user.name}, {booking.period} ({formatNights(booking.nights)}), wird endgültig gelöscht.
                </DialogDescription>
            </DialogHeader>
            <DialogFooter>
                <Button variant="glass" onClick={onClose} disabled={processing}>
                    Abbrechen
                </Button>
                <Button variant="destructive" onClick={destroy} disabled={processing}>
                    <Trash2 />
                    {processing ? 'Wird gelöscht …' : 'Buchung löschen'}
                </Button>
            </DialogFooter>
        </>
    );
}

/** Keep the last known value, so that the dialog does not collapse while it closes after a booking was deleted. */
function useLast<T>(value: T | undefined): T | undefined {
    const [last, setLast] = useState(value);

    if (value !== undefined && value !== last) {
        setLast(value);
    }

    return value ?? last;
}
