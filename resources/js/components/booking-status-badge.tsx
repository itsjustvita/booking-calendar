import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { type Booking } from '@/types';

export function BookingStatusBadge({ booking }: { booking: Pick<Booking, 'status' | 'status_name'> }) {
    return (
        <Badge
            className={cn(
                booking.status === 'gebucht'
                    ? 'border-emerald-300/40 bg-emerald-500/25 text-emerald-100'
                    : 'border-amber-300/40 bg-amber-500/25 text-amber-100',
            )}
        >
            {booking.status_name}
        </Badge>
    );
}
