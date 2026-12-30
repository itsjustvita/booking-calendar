import { SelectField, TextAreaField, TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { PRIORITY_NAMES } from '@/lib/todos';
import { type SharedData, type Todo } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface TodoFormProps {
    /** The to-do to change. Without it, a new one is created. */
    todo?: Todo;
    onSaved?: () => void;
    onCancel: () => void;
}

export function TodoForm({ todo, onSaved, onCancel }: TodoFormProps) {
    const { today } = usePage<SharedData>().props;
    const { data, setData, post, put, processing, errors } = useForm({
        titel: todo?.titel ?? '',
        beschreibung: todo?.beschreibung ?? '',
        prioritaet: String(todo?.prioritaet ?? 2),
        faelligkeitsdatum: todo?.faelligkeitsdatum ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onSaved };

        if (todo) {
            put(route('todos.update', todo.id), options);
        } else {
            post(route('todos.store'), options);
        }
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <TextField
                id="titel"
                label="Titel"
                value={data.titel}
                onChange={(event) => setData('titel', event.target.value)}
                maxLength={255}
                required
                error={errors.titel}
            />
            <TextAreaField
                id="beschreibung"
                label="Beschreibung (optional)"
                value={data.beschreibung}
                onChange={(event) => setData('beschreibung', event.target.value)}
                maxLength={1000}
                rows={3}
                error={errors.beschreibung}
            />
            <div className="grid gap-5 sm:grid-cols-2">
                <SelectField
                    id="prioritaet"
                    label="Priorität"
                    value={data.prioritaet}
                    onValueChange={(priority) => setData('prioritaet', priority)}
                    options={Object.entries(PRIORITY_NAMES).map(([value, label]) => ({ value, label }))}
                    error={errors.prioritaet}
                />
                <TextField
                    id="faelligkeitsdatum"
                    label="Fällig am (optional)"
                    type="date"
                    value={data.faelligkeitsdatum}
                    min={todo ? undefined : today}
                    max="2100-12-31"
                    onChange={(event) => setData('faelligkeitsdatum', event.target.value)}
                    error={errors.faelligkeitsdatum}
                />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="glass" onClick={onCancel} disabled={processing}>
                    Abbrechen
                </Button>
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird gespeichert …' : todo ? 'Änderungen speichern' : 'To-Do anlegen'}
                </Button>
            </div>
        </form>
    );
}
