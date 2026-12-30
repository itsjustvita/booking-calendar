import { type StaySelection } from '@/hooks/use-stay-selection';
import { bookingColor, contrastColor, dayBackground, describeDay, type HalfFill } from '@/lib/bookings';
import { formatLongDay, weekdayIndex } from '@/lib/dates';
import { type Half } from '@/lib/stay-selection';
import { cn } from '@/lib/utils';
import { type Booking, type CalendarDay } from '@/types';
import { useRef, type MouseEvent } from 'react';

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/** Columns of whole pixels, otherwise the background shines through between the days of a stay. */
const COLUMNS = 'grid grid-cols-7 supports-[width:round(1px,1px)]:grid-cols-[repeat(7,round(down,100%/7,1px))]';

const SELECTED: HalfFill = { color: 'white', stay: 'selection' };

interface BookingCalendarProps {
    days: CalendarDay[];
    bookings: Map<number, Booking>;
    selection: StaySelection;
    size?: 'large' | 'small';
}

export function BookingCalendar({ days, bookings, selection, size = 'large' }: BookingCalendarProps) {
    const pointerType = useRef('');

    const handleClick = (day: CalendarDay, event: MouseEvent<HTMLButtonElement>) => {
        // A click without a count comes from the keyboard. A finger is too wide to aim at half a day.
        const isPrecise = event.detail > 0 && pointerType.current !== 'touch';

        selection.pick(day, isPrecise ? halfAt(event) : null);
    };

    return (
        <div onPointerDown={(event) => (pointerType.current = event.pointerType)}>
            <div className={cn('mb-1', COLUMNS)} aria-hidden>
                {WEEKDAYS.map((weekday) => (
                    <div key={weekday} className={cn('text-xs font-medium text-white/70', size === 'large' ? 'px-1.5 sm:px-2' : 'px-1')}>
                        {weekday}
                    </div>
                ))}
            </div>

            <div className={cn('gap-y-1', COLUMNS)}>
                {days.map((day, index) => (
                    <DayButton
                        key={day.date}
                        day={day}
                        column={index === 0 ? weekdayIndex(day.date) + 1 : undefined}
                        morning={day.morning === null ? undefined : bookings.get(day.morning)}
                        afternoon={day.afternoon === null ? undefined : bookings.get(day.afternoon)}
                        selection={selection}
                        size={size}
                        onClick={(event) => handleClick(day, event)}
                    />
                ))}
            </div>
        </div>
    );
}

interface DayButtonProps {
    day: CalendarDay;
    column?: number;
    morning?: Booking;
    afternoon?: Booking;
    selection: StaySelection;
    size: 'large' | 'small';
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

function DayButton({ day, column, morning, afternoon, selection, size, onClick }: DayButtonProps) {
    const { arrival, departure, today } = selection;
    const isPast = day.date < today;
    const isSelecting = arrival !== null;
    const isAvailable = isSelecting ? day.date === arrival || selection.canDepartOn(day.date) : !isPast;

    const isMorningSelected = arrival !== null && departure !== null && day.date > arrival && day.date <= departure;
    const isAfternoonSelected = day.date === arrival || (isMorningSelected && day.date !== departure);
    const morningFill = isMorningSelected ? SELECTED : fillOf(morning);
    const afternoonFill = isAfternoonSelected ? SELECTED : fillOf(afternoon);

    const label = `${formatLongDay(day.date)}. ${describeDay(morning, afternoon)}`;

    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-current={day.date === today ? 'date' : undefined}
            disabled={isPast && !morning && !afternoon}
            onClick={onClick}
            onPointerEnter={() => selection.aimAt(day.date)}
            onFocus={() => selection.aimAt(day.date)}
            className={cn(
                'relative flex cursor-pointer items-start text-left leading-none font-medium tabular-nums hover:bg-white/20 disabled:cursor-default disabled:hover:bg-transparent',
                'focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-white',
                size === 'large' ? 'h-12 p-1.5 text-sm sm:p-2 lg:h-16' : 'h-9 p-1 text-xs',
                weekdayIndex(day.date) >= 5 && 'bg-white/7',
                day.date === today && 'ring-2 ring-white ring-inset',
                !isAvailable && 'opacity-45',
            )}
            style={{
                gridColumnStart: column,
                backgroundImage: dayBackground(morningFill, afternoonFill),
                // The number stands on the morning half, so only that half decides whether it has to be dark.
                color: isMorningSelected ? 'black' : morning ? contrastColor(bookingColor(morning)) : 'white',
            }}
        >
            {Number(day.date.slice(-2))}
        </button>
    );
}

function fillOf(booking?: Booking): HalfFill | null {
    return booking ? { color: bookingColor(booking), stay: booking.id } : null;
}

/** The diagonal from the upper right to the lower left corner separates the morning from the afternoon. */
function halfAt(event: MouseEvent<HTMLButtonElement>): Half {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();

    return (event.clientX - left) / width + (event.clientY - top) / height < 1 ? 'morning' : 'afternoon';
}
