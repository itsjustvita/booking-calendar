import { photoSources, photoUrl } from '@/lib/logbook';
import { type LogbookEntry } from '@/types';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { useRef, useState } from 'react';

/** Width divided by height. Taller photos get bars at the sides, so that every entry fits on the screen. */
const TALLEST_FORMAT = 3 / 4;

/** Two taps within this time in milliseconds are a double tap. */
const DOUBLE_TAP = 300;

interface LogbookPhotosProps {
    entry: LogbookEntry;
    onDoubleTap: () => void;
}

/** The photos of an entry side by side, to swipe through. */
export function LogbookPhotos({ entry: { photos, user }, onDoubleTap }: LogbookPhotosProps) {
    const strip = useRef<HTMLDivElement>(null);
    const lastTap = useRef(-Infinity);
    const [current, setCurrent] = useState(0);
    const [hearts, setHearts] = useState(0);
    const format = Math.max(TALLEST_FORMAT, Math.min(...photos.map(({ width, height }) => width / height)));

    const show = (index: number) => strip.current?.scrollTo({ left: index * strip.current.clientWidth });

    const tap = (time: number) => {
        const isDoubleTap = time - lastTap.current < DOUBLE_TAP;
        lastTap.current = isDoubleTap ? -Infinity : time;

        if (isDoubleTap) {
            setHearts((hearts) => hearts + 1);
            onDoubleTap();
        }
    };

    return (
        <div className="group relative overflow-hidden bg-black/40">
            <div
                ref={strip}
                onClick={(event) => tap(event.timeStamp)}
                onScroll={({ currentTarget }) => setCurrent(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth))}
                className="flex touch-manipulation snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain scroll-smooth select-none motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
                style={{ aspectRatio: format }}
            >
                {photos.map((photo, index) => (
                    <img
                        key={photo.id}
                        src={photoUrl(photo, 'large')}
                        srcSet={photoSources(photo)}
                        sizes="(min-width: 640px) 30rem, 100vw"
                        loading="lazy"
                        draggable={false}
                        alt={
                            photos.length > 1 ? `Foto ${index + 1} von ${photos.length}, geteilt von ${user.name}` : `Foto, geteilt von ${user.name}`
                        }
                        className="size-full shrink-0 snap-center snap-always object-contain"
                    />
                ))}
            </div>

            {hearts > 0 && (
                <Heart
                    key={hearts}
                    aria-hidden
                    className="pointer-events-none absolute inset-0 m-auto size-28 animate-heart fill-white text-white drop-shadow-lg motion-reduce:hidden"
                />
            )}

            {photos.length > 1 && (
                <>
                    <p
                        aria-hidden
                        className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white tabular-nums"
                    >
                        {current + 1}/{photos.length}
                    </p>
                    {current > 0 && (
                        <PhotoButton label="Vorheriges Foto" onClick={() => show(current - 1)} className="left-3">
                            <ChevronLeft className="size-5" />
                        </PhotoButton>
                    )}
                    {current < photos.length - 1 && (
                        <PhotoButton label="Nächstes Foto" onClick={() => show(current + 1)} className="right-3">
                            <ChevronRight className="size-5" />
                        </PhotoButton>
                    )}
                </>
            )}
        </div>
    );
}

interface PhotoButtonProps {
    label: string;
    onClick: () => void;
    className: string;
    children: React.ReactNode;
}

/** Only for the mouse and the keyboard. Fingers swipe. */
function PhotoButton({ label, onClick, className, children }: PhotoButtonProps) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className={`absolute top-1/2 hidden size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/80 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white pointer-fine:flex ${className}`}
        >
            {children}
        </button>
    );
}
