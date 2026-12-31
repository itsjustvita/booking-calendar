import { formatGermanDateTime, formatGermanRelativeTime } from '@/lib/utils';

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** When something was written: first the time that has passed, after a week the date. */
export function PostedAt({ date, className }: { date: string; className?: string }) {
    // If the clock of the device is a little slow, the time would be in the future.
    const postedAt = new Date(Math.min(Date.parse(date), Date.now()));
    const isRecent = Date.now() - postedAt.getTime() < WEEK;

    return (
        <time dateTime={date} title={formatGermanDateTime(date)} className={className}>
            {isRecent ? formatGermanRelativeTime(postedAt) : postedAt.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}
        </time>
    );
}
