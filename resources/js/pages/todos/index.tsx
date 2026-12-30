import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { TodoBadges } from '@/components/todo-badges';
import { TodoCommentForm } from '@/components/todo-comment-form';
import { TodoComments } from '@/components/todo-comments';
import { TodoForm } from '@/components/todo-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useDialogView } from '@/hooks/use-dialog-view';
import AppLayout from '@/layouts/app-layout';
import { formatLongDay } from '@/lib/dates';
import { deleteTodo, toggleTodo } from '@/lib/todos';
import { cn } from '@/lib/utils';
import { type SharedData, type Todo } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CheckCircle, Circle, MessageSquare, Pencil, Plus, Trash2 } from 'lucide-react';

interface TodoIndexProps {
    todos: Todo[];
    statistics: { total: number; offen: number; erledigt: number; ueberfaellig: number };
}

type TodoDialogView = { name: 'create' } | { name: 'comment'; todo: Todo };

/** The other comments are on the page of the to-do. */
const SHOWN_COMMENTS = 3;

export default function TodoIndex({ todos, statistics }: TodoIndexProps) {
    const { view, isOpen, show, close } = useDialogView<TodoDialogView>();

    return (
        <AppLayout>
            <Head title="To-Do Liste" />
            <PageHeader title="To-Do Liste">
                <Button variant="light" onClick={() => show({ name: 'create' })}>
                    <Plus />
                    Neues To-Do
                </Button>
            </PageHeader>

            {/* On a phone the list comes first. */}
            <div className="order-last grid grid-cols-2 gap-4 md:order-none md:grid-cols-4">
                <StatCard title="Offen" value={statistics.offen} />
                <StatCard title="Überfällig" value={statistics.ueberfaellig} />
                <StatCard title="Erledigt" value={statistics.erledigt} />
                <StatCard title="Gesamt" value={statistics.total} />
            </div>

            {todos.length === 0 && <p className="glass-text py-8 text-center">Noch nichts zu tun. Legen Sie das erste To-Do an.</p>}

            <ul className="flex flex-col gap-4">
                {todos.map((todo) => (
                    <TodoItem key={todo.id} todo={todo} onComment={() => show({ name: 'comment', todo })} />
                ))}
            </ul>

            <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
                <DialogContent>
                    {view?.name === 'create' && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Neues To-Do</DialogTitle>
                                <DialogDescription className="sr-only">Titel, Priorität und Fälligkeit des neuen To-Dos</DialogDescription>
                            </DialogHeader>
                            <TodoForm onSaved={close} onCancel={close} />
                        </>
                    )}
                    {view?.name === 'comment' && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Kommentieren</DialogTitle>
                                <DialogDescription>{view.todo.titel}</DialogDescription>
                            </DialogHeader>
                            <TodoCommentForm
                                method="post"
                                url={route('todos.comments.store', view.todo.id)}
                                label="Kommentar"
                                submitLabel="Kommentieren"
                                onSaved={close}
                                onCancel={close}
                            />
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

function TodoItem({ todo, onComment }: { todo: Todo; onComment: () => void }) {
    const { user } = usePage<SharedData>().props.auth;
    const isDone = todo.status === 'erledigt';
    const hiddenComments = todo.comments.length - SHOWN_COMMENTS;

    return (
        <li
            className={cn(
                'flex items-start gap-3 rounded-xl border p-4 text-white backdrop-blur-xl',
                todo.is_overdue ? 'border-red-300/50 bg-red-500/20' : 'border-white/30 bg-white/15',
            )}
        >
            <button
                type="button"
                onClick={() => toggleTodo(todo)}
                title={isDone ? 'Wieder öffnen' : 'Als erledigt markieren'}
                aria-label={isDone ? `${todo.titel} wieder öffnen` : `${todo.titel} als erledigt markieren`}
                className="-mx-2 -mt-1.5 -mb-2 shrink-0 cursor-pointer rounded-full p-2 text-white/80 hover:text-white"
            >
                {isDone ? <CheckCircle className="size-5 text-emerald-300" /> : <Circle className="size-5" />}
            </button>

            <div className="grid min-w-0 flex-1 gap-x-4 gap-y-3 md:grid-cols-[1fr_auto]">
                <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h2 className={cn('min-w-0 font-semibold break-words', isDone && 'text-white/70 line-through')}>
                            <Link href={route('todos.show', todo.id)} className="underline-offset-4 hover:underline">
                                {todo.titel}
                            </Link>
                        </h2>
                        <TodoBadges todo={todo} />
                    </div>
                    {todo.beschreibung && (
                        <p className={cn('text-sm break-words whitespace-pre-line', isDone ? 'text-white/70' : 'text-white/90')}>
                            {todo.beschreibung}
                        </p>
                    )}
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
                        {todo.faelligkeitsdatum && <span>Fällig: {formatLongDay(todo.faelligkeitsdatum)}</span>}
                        <span>Angelegt von {todo.creator.name}</span>
                        {todo.completed_by && <span>Erledigt von {todo.completed_by.name}</span>}
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button variant="glass" size="icon" title="Kommentieren" aria-label={`${todo.titel} kommentieren`} onClick={onComment}>
                        <MessageSquare />
                    </Button>
                    <Button variant="glass" size="icon" asChild>
                        <Link href={route('todos.edit', todo.id)} title="Bearbeiten" aria-label={`${todo.titel} bearbeiten`}>
                            <Pencil />
                        </Link>
                    </Button>
                    {user.role === 'admin' && (
                        <Button
                            variant="glass"
                            size="icon"
                            title="Löschen"
                            aria-label={`${todo.titel} löschen`}
                            onClick={() => deleteTodo(todo)}
                            className="text-red-200"
                        >
                            <Trash2 />
                        </Button>
                    )}
                </div>

                {todo.comments.length > 0 && (
                    <div className="flex flex-col gap-3 md:col-span-2">
                        <TodoComments comments={todo.comments.slice(0, SHOWN_COMMENTS)} />
                        {hiddenComments > 0 && (
                            <Link href={route('todos.show', todo.id)} className="text-sm underline underline-offset-4">
                                Alle {todo.comments.length} Kommentare ansehen
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </li>
    );
}
