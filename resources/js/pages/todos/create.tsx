import { PageHeader } from '@/components/page-header';
import { TodoForm } from '@/components/todo-form';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';

export default function CreateTodo() {
    return (
        <AppLayout>
            <Head title="Neues To-Do" />
            <PageHeader title="Neues To-Do" back={{ href: route('todos.index'), label: 'Alle To-Dos' }} />

            <Card className="glass-card w-full max-w-2xl">
                <CardContent>
                    <TodoForm onCancel={() => router.visit(route('todos.index'))} />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
