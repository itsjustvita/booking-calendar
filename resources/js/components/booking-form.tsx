import { TextAreaField, TextField } from '@/components/form-fields';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { addDays, formatNights, isDay, nightsBetween } from '@/lib/dates';
import { type Booking, type SharedData } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface BookingFormProps {
    /** The booking to change. Without it, a new one is created. */
    booking?: Booking;
    arrival?: string;
    departure?: string;
    onClose: () => void;
}

export function BookingForm({ booking, arrival = '', departure = '', onClose }: BookingFormProps) {
    const { today, stayTimes } = usePage<SharedData>().props;
    const { data, setData, post, put, processing, errors } = useForm({
        titel: booking?.titel ?? '',
        beschreibung: booking?.beschreibung ?? '',
        start_datum: booking?.start_datum ?? arrival,
        end_datum: booking?.end_datum ?? departure,
    });

    const hasArrival = isDay(data.start_datum);
    const nights = hasArrival && isDay(data.end_datum) ? nightsBetween(data.start_datum, data.end_datum) : 0;
    const earliestArrival = booking && booking.start_datum < today ? booking.start_datum : today;

    const changeArrival = (start: string) => {
        const isDepartureTooEarly = isDay(start) && data.end_datum <= start;

        setData({ ...data, start_datum: start, end_datum: isDepartureTooEarly ? addDays(start, 1) : data.end_datum });
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (booking) {
            put(route('bookings.update', booking.id), options);
        } else {
            post(route('bookings.store'), options);
        }
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <TextField
                id="titel"
                label="Titel"
                value={data.titel}
                onChange={(event) => setData('titel', event.target.value)}
                placeholder="z. B. Familienwochenende"
                maxLength={255}
                required
                error={errors.titel}
            />

            <div className="flex flex-col gap-2">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="start_datum">Anreise</Label>
                        <Input
                            id="start_datum"
                            type="date"
                            value={data.start_datum}
                            min={earliestArrival}
                            max="2100-12-31"
                            onChange={(event) => changeArrival(event.target.value)}
                            required
                            aria-invalid={Boolean(errors.start_datum)}
                            aria-describedby="start_datum-fehler"
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="end_datum">Abreise</Label>
                        <Input
                            id="end_datum"
                            type="date"
                            value={data.end_datum}
                            min={hasArrival ? addDays(data.start_datum, 1) : addDays(today, 1)}
                            max="2100-12-31"
                            onChange={(event) => setData('end_datum', event.target.value)}
                            required
                            aria-invalid={Boolean(errors.end_datum)}
                            aria-describedby="end_datum-fehler"
                        />
                    </div>
                </div>
                <InputError id="start_datum-fehler" message={errors.start_datum} />
                <InputError id="end_datum-fehler" message={errors.end_datum} />
                <p className="text-sm text-white/80" aria-live="polite">
                    {nights > 0 && <strong className="font-semibold text-white">{formatNights(nights)}. </strong>}
                    Anreise ab {stayTimes.arrivalFrom} Uhr, Abreise bis {stayTimes.departureUntil} Uhr.
                </p>
            </div>

            <TextAreaField
                id="beschreibung"
                label="Beschreibung (optional)"
                value={data.beschreibung}
                onChange={(event) => setData('beschreibung', event.target.value)}
                maxLength={1000}
                rows={3}
                error={errors.beschreibung}
            />

            <DialogFooter>
                <Button type="button" variant="glass" onClick={onClose} disabled={processing}>
                    Abbrechen
                </Button>
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird gespeichert …' : booking ? 'Änderungen speichern' : 'Buchung erstellen'}
                </Button>
            </DialogFooter>
        </form>
    );
}
