import InputError from '@/components/input-error';
import { PostedAt } from '@/components/posted-at';
import { Input } from '@/components/ui/input';
import { handleFailure, updateEntry } from '@/lib/logbook';
import { type LogbookComment, type LogbookEntry } from '@/types';
import { useHttp } from '@inertiajs/react';
import { type FormEvent, type Ref, useState } from 'react';

/** The others appear on request. */
const SHOWN_COMMENTS = 2;

export function LogbookComments({ entry }: { entry: LogbookEntry }) {
    const [isComplete, setIsComplete] = useState(false);
    const { comments } = entry;

    if (comments.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-col items-start gap-2">
            {!isComplete && comments.length > SHOWN_COMMENTS && (
                <button
                    type="button"
                    onClick={() => setIsComplete(true)}
                    className="-my-1 cursor-pointer py-1 text-sm text-white/75 underline-offset-4 hover:text-white hover:underline"
                >
                    Alle {comments.length} Kommentare ansehen
                </button>
            )}
            <ul aria-label="Kommentare" className="flex w-full flex-col gap-2">
                {(isComplete ? comments : comments.slice(-SHOWN_COMMENTS)).map((comment) => (
                    <Comment key={comment.id} comment={comment} entry={entry} />
                ))}
            </ul>
        </div>
    );
}

function Comment({ comment, entry }: { comment: LogbookComment; entry: LogbookEntry }) {
    const { processing, delete: destroy } = useHttp<Record<string, never>, { data: LogbookEntry }>({});

    const remove = () => {
        if (confirm('Diesen Kommentar löschen?')) {
            destroy(route('logbook.comments.destroy', comment.id), {
                onSuccess: ({ data: { comments } }) => updateEntry(entry.id, (entry) => ({ ...entry, comments })),
            }).catch((error) =>
                handleFailure(error, entry.id, (entry) => ({ ...entry, comments: entry.comments.filter(({ id }) => id !== comment.id) })),
            );
        }
    };

    return (
        <li className="flex flex-col gap-0.5 text-sm">
            <p className="break-words whitespace-pre-line">
                <span className="font-semibold">{comment.user.name}</span> {comment.kommentar}
            </p>
            <p className="flex gap-3 text-xs text-white/70">
                <PostedAt date={comment.created_at} />
                {comment.can_delete && (
                    <button
                        type="button"
                        onClick={remove}
                        disabled={processing}
                        className="-my-1.5 cursor-pointer py-1.5 font-medium underline-offset-4 hover:text-white hover:underline"
                    >
                        Löschen
                    </button>
                )}
            </p>
        </li>
    );
}

export function LogbookCommentForm({ entry, ref }: { entry: LogbookEntry; ref: Ref<HTMLInputElement> }) {
    const { data, setData, post, processing, errors, reset } = useHttp<{ kommentar: string }, { data: LogbookEntry }>({ kommentar: '' });
    const id = `kommentar-${entry.id}`;

    const save = (event: FormEvent) => {
        event.preventDefault();

        if (processing) {
            return;
        }

        post(route('logbook.comments.store', entry.id), {
            onSuccess: ({ data: { comments } }) => {
                updateEntry(entry.id, (entry) => ({ ...entry, comments }));
                reset();
            },
        }).catch((error) => handleFailure(error, entry.id));
    };

    return (
        <form onSubmit={save} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
                <Input
                    ref={ref}
                    id={id}
                    aria-label="Kommentar"
                    aria-invalid={Boolean(errors.kommentar)}
                    aria-describedby={`${id}-fehler`}
                    value={data.kommentar}
                    onChange={(event) => setData('kommentar', event.target.value)}
                    placeholder="Kommentieren …"
                    maxLength={1000}
                    readOnly={processing}
                    autoComplete="off"
                    enterKeyHint="send"
                    className="rounded-full px-4"
                />
                {data.kommentar.trim() !== '' && (
                    <button
                        type="submit"
                        disabled={processing}
                        className="h-9 shrink-0 cursor-pointer px-1 text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-50"
                    >
                        Senden
                    </button>
                )}
            </div>
            <InputError id={`${id}-fehler`} message={errors.kommentar} />
        </form>
    );
}
