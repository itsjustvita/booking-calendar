import { BookingStatusBadge } from '@/components/booking-status-badge';
import { CategoryBadge } from '@/components/category-badge';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { formatNights } from '@/lib/dates';
import { formatCount, formatGermanDate } from '@/lib/utils';
import { type Booking, type User } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Pencil } from 'lucide-react';

export default function ShowUser({ user, bookings }: { user: User; bookings: Booking[] }) {
    const confirmed = bookings.filter((booking) => booking.status === 'gebucht').length;

    return (
        <AppLayout>
            <Head title={user.name} />
            <PageHeader title={user.name} back={{ href: route('admin.users.index'), label: 'Alle Benutzer' }}>
                <Button variant="light" asChild>
                    <Link href={route('admin.users.edit', user.id)}>
                        <Pencil />
                        Bearbeiten
                    </Link>
                </Button>
            </PageHeader>

            <div className="grid items-start gap-4 lg:grid-cols-3">
                <Card className="glass-card">
                    <CardHeader>
                        <CardTitle>
                            <h2>Konto</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
                            <dt className="text-white/70">E-Mail</dt>
                            <dd>
                                <a href={`mailto:${user.email}`} className="break-all text-sky-200 underline-offset-4 hover:underline">
                                    {user.email}
                                </a>
                            </dd>
                            <dt className="text-white/70">Rolle</dt>
                            <dd>{user.role === 'admin' ? 'Administrator' : 'Benutzer'}</dd>
                            <dt className="text-white/70">Status</dt>
                            <dd>{user.is_active ? 'Aktiv' : 'Inaktiv'}</dd>
                            <dt className="text-white/70">Kategorie</dt>
                            <dd>{user.category ? <CategoryBadge category={user.category} /> : 'Keine'}</dd>
                            <dt className="text-white/70">Angelegt am</dt>
                            <dd>{formatGermanDate(user.created_at)}</dd>
                        </dl>
                    </CardContent>
                </Card>

                <Card className="glass-card lg:col-span-2">
                    <CardHeader>
                        <CardTitle>
                            <h2>{formatCount(bookings.length, 'Buchung', 'Buchungen')}</h2>
                        </CardTitle>
                        {bookings.length > 0 && <p className="text-sm text-white/80">Davon {confirmed} gebucht</p>}
                    </CardHeader>
                    <CardContent>
                        {bookings.length === 0 && <p className="text-sm text-white/80">{user.name} hat noch nichts gebucht.</p>}

                        <ul className="divide-y divide-white/15">
                            {bookings.map((booking) => (
                                <li key={booking.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                                    <div className="min-w-0">
                                        <p className="font-medium break-words">{booking.titel}</p>
                                        <p className="text-sm text-white/80">
                                            {booking.period} ({formatNights(booking.nights)})
                                        </p>
                                    </div>
                                    <BookingStatusBadge booking={booking} />
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
