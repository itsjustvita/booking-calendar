import { BookingCalendar } from '@/components/booking-calendar';
import { BookingDialog } from '@/components/booking-dialog';
import { CalendarLegend } from '@/components/calendar-legend';
import { StatCard } from '@/components/stat-card';
import { StaySelectionHint } from '@/components/stay-selection-hint';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBookingDialog } from '@/hooks/use-booking-dialog';
import { useStaySelection } from '@/hooks/use-stay-selection';
import AppLayout from '@/layouts/app-layout';
import { bookingsById } from '@/lib/bookings';
import { formatNights } from '@/lib/dates';
import { type BookedStay, type Booking, type CalendarMonth } from '@/types';
import { Head, router } from '@inertiajs/react';
import { Calendar, ChevronLeft, ChevronRight, Moon, Plus, TrendingUp } from 'lucide-react';

interface YearCalendarProps {
    year: number;
    months: CalendarMonth[];
    bookings: Booking[];
    bookedStays: BookedStay[];
    statistics: { bookings: number; nights: number; busiest_month: { name: string; nights: number } | null };
}

export default function YearCalendar({ year, months, bookings, bookedStays, statistics }: YearCalendarProps) {
    const dialog = useBookingDialog();
    const selection = useStaySelection(bookedStays, dialog);
    const knownBookings = bookingsById(bookings);

    const showYear = (year: number) => {
        router.get(route('year-calendar'), { year }, { preserveState: true, preserveScroll: true });
    };

    return (
        <AppLayout>
            <Head title={`Jahreskalender ${year}`} />

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Voriges Jahr"
                        onClick={() => showYear(year - 1)}
                        className="text-white hover:bg-white/20 hover:text-white"
                    >
                        <ChevronLeft />
                    </Button>
                    <h1 className="glass-heading text-3xl font-bold tabular-nums">{year}</h1>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Nächstes Jahr"
                        onClick={() => showYear(year + 1)}
                        className="text-white hover:bg-white/20 hover:text-white"
                    >
                        <ChevronRight />
                    </Button>
                </div>
                <Button variant="light" onClick={() => dialog.show({ name: 'create', arrival: '', departure: '' })}>
                    <Plus />
                    Neue Buchung
                </Button>
            </div>

            {/* On a phone the calendar comes first. */}
            <div className="order-last grid grid-cols-2 gap-4 md:order-none md:grid-cols-3">
                <StatCard title={`Buchungen ${year}`} value={statistics.bookings} icon={Calendar} />
                <StatCard title="Belegte Nächte" value={statistics.nights} icon={Moon} />
                <StatCard
                    title="Stärkster Monat"
                    value={statistics.busiest_month?.name ?? '–'}
                    hint={statistics.busiest_month ? formatNights(statistics.busiest_month.nights) : 'Noch keine Buchungen'}
                    icon={TrendingUp}
                />
            </div>

            <CalendarLegend bookings={bookings} />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {months.map((month) => (
                    <Card key={month.month} className="glass-card gap-3 py-4">
                        <CardHeader className="px-4">
                            <CardTitle className="text-lg">
                                <h2>{month.name}</h2>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="px-4">
                            <BookingCalendar days={month.days} bookings={knownBookings} selection={selection} size="small" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* While a stay is being chosen, the next step stays in view. */}
            <StaySelectionHint selection={selection} className="sticky bottom-4 z-20" />

            <BookingDialog dialog={dialog} bookings={knownBookings} days={months.flatMap((month) => month.days)} selection={selection} />
        </AppLayout>
    );
}
