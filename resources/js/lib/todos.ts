import { type Todo } from '@/types';
import { router } from '@inertiajs/react';

export const PRIORITY_NAMES: Record<Todo['prioritaet'], string> = { 1: 'Niedrig', 2: 'Mittel', 3: 'Hoch' };

export function toggleTodo(todo: Todo) {
    router.patch(route(todo.status === 'offen' ? 'todos.complete' : 'todos.reopen', todo.id), {}, { preserveScroll: true });
}

export function deleteTodo(todo: Todo) {
    if (confirm(`„${todo.titel}“ mit allen Kommentaren löschen?`)) {
        router.delete(route('todos.destroy', todo.id), { preserveScroll: true });
    }
}
