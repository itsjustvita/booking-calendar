import { type LogbookEntry, type LogbookPhoto } from '@/types';
import { router } from '@inertiajs/react';

/** The longer edge of the small version in pixels, see LogbookPhoto::SIZES on the server. */
const SMALL = 640;

export function photoUrl(photo: LogbookPhoto, size: 'large' | 'small'): string {
    return route('logbook.photos.show', [photo.id, size]);
}

/** Lets the browser choose the version that fits the screen. */
export function photoSources(photo: LogbookPhoto): string {
    const smallWidth = Math.round(photo.width * Math.min(1, SMALL / Math.max(photo.width, photo.height)));

    return `${photoUrl(photo, 'small')} ${smallWidth}w, ${photoUrl(photo, 'large')} ${photo.width}w`;
}

/**
 * Change an entry in the list, or remove it with null.
 * Loading the list again would throw away everything that was loaded while scrolling.
 * After an action only what it changes is replaced, because the answers of two actions can arrive in any order.
 */
export function updateEntry(id: number, update: (entry: LogbookEntry) => LogbookEntry | null) {
    router.replaceProp('entries.data', (entries: unknown) =>
        ((entries ?? []) as LogbookEntry[]).map((entry) => (entry.id === id ? update(entry) : entry)).filter((entry) => entry !== null),
    );
    // The menu loads pages ahead. Those do not know about the change.
    router.flushAll();
}

/**
 * An action was not saved. What somebody else has deleted in the meantime disappears.
 * Everything else stays as it is, because the list can contain a comment that is not sent yet.
 */
export function handleFailure(
    { response }: { response?: { status: number } },
    entryId: number,
    withoutDeleted: (entry: LogbookEntry) => LogbookEntry | null = () => null,
) {
    const isDeleted = response?.status === 404;
    const message = isDeleted ? 'Das wurde inzwischen gelöscht.' : 'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.';

    router.flash({ toast: { type: 'error', message } });

    if (isDeleted) {
        updateEntry(entryId, withoutDeleted);
    } else {
        // Leads to the login page if the session has ended. Without a connection, the toaster says so.
        router.reload({ only: ['auth'] });
    }
}

/** Gefällt Ihnen, Anna und 3 weiteren */
export function describeLikes(likes: LogbookEntry['likes'], userId: number, limit = Infinity): string {
    const names = [...likes]
        .sort((a, b) => Number(b.id === userId) - Number(a.id === userId))
        .map(({ id, name }) => (id === userId ? 'Ihnen' : name));
    const shown = names.length > limit ? [...names.slice(0, limit - 1), `${names.length - limit + 1} weiteren`] : names;

    return `Gefällt ${new Intl.ListFormat('de').format(shown)}`;
}
