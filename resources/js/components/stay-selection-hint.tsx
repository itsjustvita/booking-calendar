import { Button } from '@/components/ui/button';
import { type StaySelection } from '@/hooks/use-stay-selection';
import { formatNights, formatShortDay, nightsBetween } from '@/lib/dates';
import { cn } from '@/lib/utils';

export function StaySelectionHint({ selection, className }: { selection: StaySelection; className?: string }) {
    const { arrival, departure, latestDeparture } = selection;

    if (arrival === null) {
        return null;
    }

    return (
        <div
            role="status"
            className={cn(
                'flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 text-sm text-slate-900 shadow-lg',
                className,
            )}
        >
            <span>
                <strong className="font-semibold">Anreise {formatShortDay(arrival)}.</strong>{' '}
                {departure ? (
                    <>
                        Abreise {formatShortDay(departure)}, {formatNights(nightsBetween(arrival, departure))}.
                    </>
                ) : (
                    <>Jetzt den Abreisetag wählen{latestDeparture && <>, spätestens {formatShortDay(latestDeparture)}</>}.</>
                )}
            </span>
            <Button variant="outline" size="sm" onClick={selection.cancel} className="border-slate-300">
                Abbrechen
            </Button>
        </div>
    );
}
