import { BookingCalendar } from '@/components/booking-calendar';
import { BookingDialog } from '@/components/booking-dialog';
import { BookingStatusBadge } from '@/components/booking-status-badge';
import { CalendarLegend } from '@/components/calendar-legend';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { StaySelectionHint } from '@/components/stay-selection-hint';
import { TodayCard } from '@/components/today-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WeatherCard, type WeatherData } from '@/components/weather-card';
import { useBookingDialog } from '@/hooks/use-booking-dialog';
import { useStaySelection } from '@/hooks/use-stay-selection';
import AppLayout from '@/layouts/app-layout';
import { bookingColor, bookingsById } from '@/lib/bookings';
import { formatNights } from '@/lib/dates';
import { formatGermanNumber } from '@/lib/utils';
import { type BookedStay, type Booking, type CalendarMonth } from '@/types';
import { Head, Link, router, usePoll } from '@inertiajs/react';
import { Calendar, CheckSquare, ChevronLeft, ChevronRight, Clock, Plus, TrendingUp } from 'lucide-react';

interface DashboardProps {
    month: CalendarMonth;
    bookings: Booking[];
    bookedStays: BookedStay[];
    todayBookings: Booking[];
    nextBooking: Booking | null;
    upcoming: Booking[];
    statistics: { bookings: number; nights: number; occupancy: number; upcoming: number };
    todoStats: { total: number; open: number; completed: number; overdue: number };
    weatherData: WeatherData | null;
}

const LIVE_PROPS = [
    'today',
    'month',
    'bookings',
    'bookedStays',
    'todayBookings',
    'nextBooking',
    'upcoming',
    'statistics',
    'todoStats',
    'weatherData',
];

export default function Dashboard({
    month,
    bookings,
    bookedStays,
    todayBookings,
    nextBooking,
    upcoming,
    statistics,
    todoStats,
    weatherData,
}: DashboardProps) {
    const dialog = useBookingDialog();
    const selection = useStaySelection(bookedStays, dialog);
    const knownBookings = bookingsById([...bookings, ...todayBookings, ...upcoming, ...(nextBooking ? [nextBooking] : [])]);
    const isCurrentMonth = month.days.some((day) => day.date === selection.today);

    usePoll(30_000, { only: LIVE_PROPS });

    const showMonth = (offset: number) => {
        const target = new Date(Date.UTC(month.year, month.month - 1 + offset));

        visitMonth({ year: target.getUTCFullYear(), month: target.getUTCMonth() + 1 });
    };

    const visitMonth = (data: { year: number; month: number } | Record<string, never>) => {
        router.get(route('dashboard'), data, { preserveState: true, preserveScroll: true });
    };

    const openDetails = (booking: Booking) => dialog.show({ name: 'details', id: booking.id });

    return (
        <AppLayout>
            <Head title="Dashboard" />

            <PageHeader title="Dashboard">
                <Button variant="light" onClick={() => dialog.show({ name: 'create', arrival: '', departure: '' })}>
                    <Plus />
                    Neue Buchung
                </Button>
            </PageHeader>

            <div className="grid gap-6 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
                <Card className="glass-card gap-4 py-4 lg:col-span-2 lg:row-span-2 lg:py-6">
                    <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 lg:px-6">
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Voriger Monat"
                            onClick={() => showMonth(-1)}
                            className="hover:bg-white/20 hover:text-white"
                        >
                            <ChevronLeft />
                        </Button>
                        <div className="flex items-center gap-3">
                            <h2 className="text-lg font-semibold" aria-live="polite">
                                {month.name} {month.year}
                            </h2>
                            {!isCurrentMonth && (
                                <Button variant="glass" size="sm" onClick={() => visitMonth({})}>
                                    Heute
                                </Button>
                            )}
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Nächster Monat"
                            onClick={() => showMonth(1)}
                            className="hover:bg-white/20 hover:text-white"
                        >
                            <ChevronRight />
                        </Button>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4 px-4 lg:px-6">
                        <BookingCalendar days={month.days} bookings={knownBookings} selection={selection} />
                        <StaySelectionHint selection={selection} />
                        <CalendarLegend bookings={bookings} />
                    </CardContent>
                </Card>

                <TodayCard bookings={todayBookings} nextBooking={nextBooking} onOpen={openDetails} />

                <WeatherCard weather={weatherData} className="max-lg:order-last" />

                <div className="grid grid-cols-2 gap-4 lg:col-span-3 lg:grid-cols-4">
                    <StatCard
                        title={`Buchungen im ${month.name}`}
                        value={formatGermanNumber(statistics.bookings)}
                        hint={formatNights(statistics.nights)}
                        icon={Calendar}
                    />
                    <StatCard
                        title={`Auslastung im ${month.name}`}
                        value={`${statistics.occupancy} %`}
                        hint="der Nächte sind belegt"
                        icon={TrendingUp}
                    />
                    <StatCard
                        title="Anstehende Anreisen"
                        value={formatGermanNumber(statistics.upcoming)}
                        hint="in den nächsten 30 Tagen"
                        icon={Clock}
                    />
                    <StatCard
                        title="Offene To-Dos"
                        value={formatGermanNumber(todoStats.open)}
                        hint={
                            <Link href={route('todos.index')} className="underline underline-offset-4 hover:text-white">
                                {todoStats.overdue > 0 ? `${todoStats.overdue} überfällig` : 'Zur Liste'}
                            </Link>
                        }
                        icon={CheckSquare}
                    />
                </div>

                <Card className="glass-card gap-4 lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Kommende Buchungen</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4">
                        {upcoming.length === 0 ? (
                            <p className="px-2 text-sm text-white/80">
                                Keine kommenden Buchungen. Wählen Sie im Kalender einen freien Tag, um zu buchen.
                            </p>
                        ) : (
                            <ul className="flex flex-col divide-y divide-white/15">
                                {upcoming.map((booking) => (
                                    <li key={booking.id}>
                                        <button
                                            type="button"
                                            onClick={() => openDetails(booking)}
                                            className="flex w-full items-start gap-3 rounded-md px-2 py-3 text-left hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                                        >
                                            <span
                                                className="mt-1.5 size-3 shrink-0 rounded-full"
                                                style={{ backgroundColor: bookingColor(booking) }}
                                            />
                                            <span className="flex min-w-0 flex-1 flex-col">
                                                <span className="font-semibold break-words">{booking.titel}</span>
                                                <span className="text-sm text-white/80">
                                                    {booking.period} ({formatNights(booking.nights)}), {booking.user.name}
                                                </span>
                                            </span>
                                            <BookingStatusBadge booking={booking} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>

            <BookingDialog dialog={dialog} bookings={knownBookings} days={month.days} selection={selection} />
        </AppLayout>
    );
}
