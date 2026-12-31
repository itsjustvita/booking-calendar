import { LogbookCommentForm, LogbookComments } from '@/components/logbook-comments';
import { LogbookPhotos } from '@/components/logbook-photos';
import { PostedAt } from '@/components/posted-at';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { describeLikes, handleFailure, updateEntry } from '@/lib/logbook';
import { cn } from '@/lib/utils';
import { type LogbookEntry, type SharedData } from '@/types';
import { useHttp, usePage } from '@inertiajs/react';
import { Heart, MessageCircle, Trash2 } from 'lucide-react';
import { type ComponentProps, useRef, useState } from 'react';

/** How many of the people who like an entry are listed. The others appear on request. */
const LISTED_LIKES = 3;

/** One entry of the logbook with everything that can be done with it. */
export function LogbookCard({ entry }: { entry: LogbookEntry }) {
    const { user } = usePage<SharedData>().props.auth;
    const getInitials = useInitials();
    const commentField = useRef<HTMLInputElement>(null);
    const like = useHttp<Record<string, never>, { data: LogbookEntry }>({});
    const removal = useHttp({});
    const isLiked = entry.likes.some(({ id }) => id === user.id);

    const toggleLike = () => {
        if (like.processing) {
            return;
        }

        // The heart answers at once. If it cannot be saved, it disappears again.
        const others = entry.likes.filter(({ id }) => id !== user.id);
        updateEntry(entry.id, (entry) => ({ ...entry, likes: isLiked ? others : [...others, { id: user.id, name: user.name }] }));

        like.submit(isLiked ? 'delete' : 'put', route('logbook.likes.store', entry.id), {
            onSuccess: ({ data: { likes } }) => updateEntry(entry.id, (entry) => ({ ...entry, likes })),
        }).catch((error) => {
            updateEntry(entry.id, (current) => ({ ...current, likes: entry.likes }));
            handleFailure(error, entry.id);
        });
    };

    const remove = () => {
        if (confirm('Diesen Eintrag mit allen Fotos und Kommentaren löschen?')) {
            removal
                .delete(route('logbook.destroy', entry.id), { onSuccess: () => updateEntry(entry.id, () => null) })
                .catch((error) => handleFailure(error, entry.id));
        }
    };

    return (
        <article aria-label={`Eintrag von ${entry.user.name}`} className="flex flex-col">
            <header className="flex items-center gap-3 px-4 py-3">
                <Avatar className="size-9">
                    <AvatarFallback className="border border-white/30 bg-white/20 text-xs text-white">{getInitials(entry.user.name)}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col">
                    <h2 className="truncate text-sm font-semibold">{entry.user.name}</h2>
                    <PostedAt date={entry.created_at} className="text-xs text-white/70" />
                </div>
                {entry.can_delete && (
                    <IconButton label="Eintrag löschen" onClick={remove} disabled={removal.processing} className="-mr-2 text-white/70">
                        <Trash2 className="size-4.5" />
                    </IconButton>
                )}
            </header>

            <LogbookPhotos entry={entry} onDoubleTap={() => !isLiked && toggleLike()} />

            <div className="flex flex-col gap-2.5 px-4 pt-2 pb-4">
                {/* All in one row, so that the heart does not slip away under the finger. */}
                <div className="-ml-2 flex items-center">
                    <IconButton label="Gefällt mir" aria-pressed={isLiked} onClick={toggleLike}>
                        <Heart className={cn('size-6 transition-transform active:scale-90', isLiked && 'fill-rose-500 text-rose-500')} />
                    </IconButton>
                    <IconButton label="Kommentieren" onClick={() => commentField.current?.focus()}>
                        <MessageCircle className="size-6" />
                    </IconButton>
                    {entry.likes.length > 0 && <Likes likes={entry.likes} userId={user.id} />}
                </div>

                {entry.text && (
                    <p className="text-sm break-words whitespace-pre-line">
                        <span className="font-semibold">{entry.user.name}</span> {entry.text}
                    </p>
                )}

                <LogbookComments entry={entry} />
                <LogbookCommentForm entry={entry} ref={commentField} />
            </div>
        </article>
    );
}

function Likes({ likes, userId }: { likes: LogbookEntry['likes']; userId: number }) {
    const [isComplete, setIsComplete] = useState(false);

    if (isComplete || likes.length <= LISTED_LIKES) {
        return <p className="ml-2 min-w-0 flex-1 text-sm">{describeLikes(likes, userId)}</p>;
    }

    return (
        <button type="button" onClick={() => setIsComplete(true)} className="ml-2 min-w-0 flex-1 cursor-pointer text-left text-sm">
            {describeLikes(likes, userId, LISTED_LIKES)}
        </button>
    );
}

function IconButton({ label, className, ...props }: { label: string } & ComponentProps<'button'>) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={cn(
                'flex size-10 cursor-pointer items-center justify-center rounded-full hover:text-white/80 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50',
                className,
            )}
            {...props}
        />
    );
}
