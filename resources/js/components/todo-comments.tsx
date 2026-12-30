import { TodoCommentForm } from '@/components/todo-comment-form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useDialogView } from '@/hooks/use-dialog-view';
import { formatGermanDateTime } from '@/lib/utils';
import { type SharedData, type TodoComment } from '@/types';
import { router, usePage } from '@inertiajs/react';

type CommentDialogView = { name: 'reply' | 'edit'; comment: TodoComment };

/** The comments with their replies, and everything that can be done with them. */
export function TodoComments({ comments }: { comments: TodoComment[] }) {
    const { view, isOpen, show, close } = useDialogView<CommentDialogView>();

    return (
        <>
            <ul className="flex flex-col gap-3">
                {comments.map((comment) => (
                    <li key={comment.id} className="flex flex-col gap-2">
                        <Comment comment={comment} onReply={() => show({ name: 'reply', comment })} onEdit={() => show({ name: 'edit', comment })} />
                        {comment.replies && comment.replies.length > 0 && (
                            <ul className="ml-3 flex flex-col gap-2 border-l border-white/25 pl-3" aria-label={`Antworten auf ${comment.user.name}`}>
                                {comment.replies.map((reply) => (
                                    <li key={reply.id}>
                                        <Comment comment={reply} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                ))}
            </ul>

            <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
                <DialogContent>
                    {view?.name === 'reply' && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Auf {view.comment.user.name} antworten</DialogTitle>
                                <DialogDescription className="line-clamp-3">{view.comment.kommentar}</DialogDescription>
                            </DialogHeader>
                            <TodoCommentForm
                                method="post"
                                url={route('todos.comments.reply', view.comment.id)}
                                label="Antwort"
                                submitLabel="Antworten"
                                onSaved={close}
                                onCancel={close}
                            />
                        </>
                    )}
                    {view?.name === 'edit' && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Kommentar bearbeiten</DialogTitle>
                                <DialogDescription className="sr-only">Der Text Ihres Kommentars</DialogDescription>
                            </DialogHeader>
                            <TodoCommentForm
                                method="put"
                                url={route('todos.comments.update', view.comment.id)}
                                label="Kommentar"
                                submitLabel="Änderungen speichern"
                                text={view.comment.kommentar}
                                onSaved={close}
                                onCancel={close}
                            />
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

interface CommentProps {
    comment: TodoComment;
    /** Replies can neither be answered nor changed. */
    onReply?: () => void;
    onEdit?: () => void;
}

function Comment({ comment, onReply, onEdit }: CommentProps) {
    const { user } = usePage<SharedData>().props.auth;
    const isOwn = comment.user.id === user.id;

    const destroy = () => {
        if (confirm(comment.replies?.length ? 'Diesen Kommentar mit allen Antworten löschen?' : 'Diesen Kommentar löschen?')) {
            router.delete(route('todos.comments.destroy', comment.id), { preserveScroll: true });
        }
    };

    return (
        <div className="flex flex-col gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2">
            <p className="text-sm break-words whitespace-pre-line">{comment.kommentar}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
                <span>
                    {comment.user.name}, {formatGermanDateTime(comment.created_at)}
                    {comment.edited_at && ' (bearbeitet)'}
                </span>
                {onReply && <CommentAction label="Antworten" onClick={onReply} />}
                {onEdit && isOwn && <CommentAction label="Bearbeiten" onClick={onEdit} />}
                {(isOwn || user.role === 'admin') && <CommentAction label="Löschen" onClick={destroy} />}
            </div>
        </div>
    );
}

function CommentAction({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} className="-my-1.5 cursor-pointer py-1.5 font-medium text-white underline-offset-4 hover:underline">
            {label}
        </button>
    );
}
