import { BookingDialog } from '@/components/booking-dialog';
import { BookingStatusBadge } from '@/components/booking-status-badge';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBookingDialog } from '@/hooks/use-booking-dialog';
import AppLayout from '@/layouts/app-layout';
import { bookingsById } from '@/lib/bookings';
import { formatNights } from '@/lib/dates';
import { formatGermanDate, formatGermanNumber } from '@/lib/utils';
import { type Booking } from '@/types';
import { Head, router } from '@inertiajs/react';
import { Calendar, ChevronLeft, ChevronRight, Eye, Moon, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react';

interface BookingOverviewProps {
    bookings: Booking[];
    statistics: {
        total_bookings: number;
        confirmed_bookings: number;
        reserved_bookings: number;
        total_nights: number;
        average_stay: number;
        busiest_month: { name: string; nights: number } | null;
    };
    year: number;
    availableYears: number[];
}

const CELL = 'lg:px-4 lg:py-3 lg:align-top';

export default function BookingOverview({ bookings, statistics, year, availableYears }: BookingOverviewProps) {
    const dialog = useBookingDialog();

    const showYear = (year: number) => {
        router.get(route('booking-overview'), { year }, { preserveState: true, preserveScroll: true });
    };

    return (
        <AppLayout>
            <Head title={`Buchungsübersicht ${year}`} />

            <PageHeader title={`Buchungsübersicht ${year}`}>
                <Button variant="glass" size="icon" aria-label="Voriges Jahr" onClick={() => showYear(year - 1)}>
                    <ChevronLeft />
                </Button>
                <Select value={String(year)} onValueChange={(value) => showYear(Number(value))}>
                    <SelectTrigger className="w-24" aria-label="Jahr">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {availableYears.map((availableYear) => (
                            <SelectItem key={availableYear} value={String(availableYear)}>
                                {availableYear}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Button variant="glass" size="icon" aria-label="Nächstes Jahr" onClick={() => showYear(year + 1)}>
                    <ChevronRight />
                </Button>
                <Button variant="light" onClick={() => dialog.show({ name: 'create', arrival: '', departure: '' })}>
                    <Plus />
                    Neue Buchung
                </Button>
            </PageHeader>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <StatCard
                    title="Buchungen"
                    value={formatGermanNumber(statistics.total_bookings)}
                    hint={`${statistics.confirmed_bookings} gebucht, ${statistics.reserved_bookings} reserviert`}
                    icon={Calendar}
                />
                <StatCard
                    title="Belegte Nächte"
                    value={formatGermanNumber(statistics.total_nights)}
                    hint={`im Schnitt ${formatGermanNumber(statistics.average_stay, 1)} pro Buchung`}
                    icon={Moon}
                />
                <StatCard
                    title="Stärkster Monat"
                    value={statistics.busiest_month?.name ?? '–'}
                    hint={statistics.busiest_month ? formatNights(statistics.busiest_month.nights) : 'Noch keine Buchungen'}
                    icon={TrendingUp}
                />
            </div>

            <Card className="glass-card gap-4">
                <CardHeader>
                    <CardTitle>Alle Buchungen {year}</CardTitle>
                </CardHeader>
                <CardContent className="px-4 lg:px-2">
                    {bookings.length === 0 ? (
                        <p className="px-2 text-sm text-white/80">Für {year} ist noch nichts gebucht.</p>
                    ) : (
                        // On small screens every row becomes a block, so that nothing has to be scrolled sideways.
                        <table className="block w-full text-sm lg:table">
                            <thead className="sr-only lg:not-sr-only lg:table-header-group">
                                <tr className="text-left text-white/70">
                                    <th className="px-4 py-2 font-medium">Buchung</th>
                                    <th className="px-4 py-2 font-medium">Zeitraum</th>
                                    <th className="px-4 py-2 font-medium">Gast</th>
                                    <th className="px-4 py-2 font-medium">Status</th>
                                    <th className="px-4 py-2 font-medium">Eingetragen</th>
                                    <th className="px-4 py-2 text-right font-medium">Aktionen</th>
                                </tr>
                            </thead>
                            <tbody className="block divide-y divide-white/15 lg:table-row-group">
                                {bookings.map((booking) => (
                                    <tr key={booking.id} className="flex flex-col gap-2 px-2 py-4 lg:table-row">
                                        <td className={CELL}>
                                            <p className="text-base font-semibold break-words lg:text-sm">{booking.titel}</p>
                                            {booking.beschreibung && <p className="line-clamp-2 max-w-xs text-white/70">{booking.beschreibung}</p>}
                                        </td>
                                        <td className={CELL}>
                                            <p>{booking.period}</p>
                                            <p className="text-white/70">{formatNights(booking.nights)}</p>
                                        </td>
                                        <td className={CELL}>
                                            <p>{booking.user.name}</p>
                                            <p className="break-all text-white/70">{booking.user.email}</p>
                                        </td>
                                        <td className={CELL}>
                                            <BookingStatusBadge booking={booking} />
                                        </td>
                                        <td className={`${CELL} text-white/70`}>
                                            <span className="lg:hidden">Eingetragen am </span>
                                            {formatGermanDate(booking.created_at)}
                                        </td>
                                        <td className={CELL}>
                                            <div className="flex gap-1 lg:justify-end">
                                                <Button
                                                    variant="glass"
                                                    size="icon"
                                                    title="Ansehen"
                                                    aria-label={`${booking.titel} ansehen`}
                                                    onClick={() => dialog.show({ name: 'details', id: booking.id })}
                                                >
                                                    <Eye />
                                                </Button>
                                                {booking.can_edit && (
                                                    <Button
                                                        variant="glass"
                                                        size="icon"
                                                        title="Bearbeiten"
                                                        aria-label={`${booking.titel} bearbeiten`}
                                                        onClick={() => dialog.show({ name: 'edit', id: booking.id })}
                                                    >
                                                        <Pencil />
                                                    </Button>
                                                )}
                                                {booking.can_delete && (
                                                    <Button
                                                        variant="glass"
                                                        size="icon"
                                                        title="Löschen"
                                                        aria-label={`${booking.titel} löschen`}
                                                        onClick={() => dialog.show({ name: 'delete', id: booking.id })}
                                                        className="text-red-200"
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </CardContent>
            </Card>

            <BookingDialog dialog={dialog} bookings={bookingsById(bookings)} />
        </AppLayout>
    );
}
