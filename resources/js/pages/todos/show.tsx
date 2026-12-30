import { PageHeader } from '@/components/page-header';
import { TodoBadges } from '@/components/todo-badges';
import { TodoCommentForm } from '@/components/todo-comment-form';
import { TodoComments } from '@/components/todo-comments';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { formatLongDay } from '@/lib/dates';
import { deleteTodo, toggleTodo } from '@/lib/todos';
import { formatGermanDateTime } from '@/lib/utils';
import { type SharedData, type Todo } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Check, Pencil, Trash2, Undo2 } from 'lucide-react';

export default function ShowTodo({ todo }: { todo: Todo }) {
    const { user } = usePage<SharedData>().props.auth;
    const isOpen = todo.status === 'offen';

    return (
        <AppLayout>
            <Head title={todo.titel} />
            <PageHeader title={todo.titel} back={{ href: route('todos.index'), label: 'Alle To-Dos' }}>
                <Button variant="light" onClick={() => toggleTodo(todo)}>
                    {isOpen ? <Check /> : <Undo2 />}
                    {isOpen ? 'Als erledigt markieren' : 'Wieder öffnen'}
                </Button>
                <Button variant="glass" asChild>
                    <Link href={route('todos.edit', todo.id)}>
                        <Pencil />
                        Bearbeiten
                    </Link>
                </Button>
                {user.role === 'admin' && (
                    <Button variant="glass" onClick={() => deleteTodo(todo)} className="text-red-200">
                        <Trash2 />
                        Löschen
                    </Button>
                )}
            </PageHeader>

            <div className="grid items-start gap-4 lg:grid-cols-2">
                <Card className="glass-card">
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-wrap gap-2">
                            <TodoBadges todo={todo} />
                        </div>
                        {todo.beschreibung && <p className="break-words whitespace-pre-line">{todo.beschreibung}</p>}
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                            <dt className="text-white/70">Status</dt>
                            <dd>{isOpen ? 'Offen' : 'Erledigt'}</dd>
                            {todo.faelligkeitsdatum && (
                                <>
                                    <dt className="text-white/70">Fällig am</dt>
                                    <dd>{formatLongDay(todo.faelligkeitsdatum)}</dd>
                                </>
                            )}
                            <dt className="text-white/70">Angelegt</dt>
                            <dd>
                                {formatGermanDateTime(todo.created_at)}, {todo.creator.name}
                            </dd>
                            {todo.completed_at && (
                                <>
                                    <dt className="text-white/70">Erledigt</dt>
                                    <dd>
                                        {formatGermanDateTime(todo.completed_at)}
                                        {todo.completed_by && `, ${todo.completed_by.name}`}
                                    </dd>
                                </>
                            )}
                        </dl>
                    </CardContent>
                </Card>

                <Card className="glass-card">
                    <CardHeader>
                        <CardTitle>
                            <h2>Kommentare</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-6">
                        <TodoComments comments={todo.comments} />
                        <TodoCommentForm
                            method="post"
                            url={route('todos.comments.store', todo.id)}
                            label="Neuer Kommentar"
                            submitLabel="Kommentieren"
                        />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
