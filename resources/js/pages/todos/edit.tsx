import { PageHeader } from '@/components/page-header';
import { TodoForm } from '@/components/todo-form';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type Todo } from '@/types';
import { Head, router } from '@inertiajs/react';

export default function EditTodo({ todo }: { todo: Todo }) {
    return (
        <AppLayout>
            <Head title="To-Do bearbeiten" />
            <PageHeader title="To-Do bearbeiten" back={{ href: route('todos.index'), label: 'Alle To-Dos' }} />

            <Card className="glass-card w-full max-w-2xl">
                <CardContent>
                    <TodoForm todo={todo} onCancel={() => router.visit(route('todos.index'))} />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
