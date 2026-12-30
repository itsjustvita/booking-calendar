import { Field, TextAreaField, TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { type UserCategory } from '@/types';
import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface CategoryFormProps {
    /** The category to change. Without it, a new one is created. */
    category?: UserCategory;
    onSaved?: () => void;
    onCancel: () => void;
}

export function CategoryForm({ category, onSaved, onCancel }: CategoryFormProps) {
    const { data, setData, post, put, processing, errors } = useForm({
        name: category?.name ?? '',
        color: category?.color ?? '#3B82F6',
        description: category?.description ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onSaved };

        if (category) {
            put(route('admin.categories.update', category.id), options);
        } else {
            post(route('admin.categories.store'), options);
        }
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <TextField
                id="name"
                label="Name"
                value={data.name}
                onChange={(event) => setData('name', event.target.value)}
                maxLength={255}
                required
                error={errors.name}
            />
            <Field id="color" label="Farbe" error={errors.color}>
                <div className="flex gap-3">
                    <input
                        type="color"
                        aria-label="Farbe auswählen"
                        value={data.color}
                        onChange={(event) => setData('color', event.target.value)}
                        className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-white/25 bg-white/10 p-1"
                    />
                    <Input
                        id="color"
                        value={data.color}
                        onChange={(event) => setData('color', event.target.value)}
                        pattern="#[0-9A-Fa-f]{6}"
                        title="Ein # und sechs Stellen, zum Beispiel #3B82F6"
                        required
                        aria-invalid={Boolean(errors.color)}
                        aria-describedby="color-fehler"
                    />
                </div>
            </Field>
            <TextAreaField
                id="description"
                label="Beschreibung (optional)"
                value={data.description}
                onChange={(event) => setData('description', event.target.value)}
                maxLength={1000}
                rows={3}
                error={errors.description}
            />
            <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="glass" onClick={onCancel} disabled={processing}>
                    Abbrechen
                </Button>
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird gespeichert …' : category ? 'Änderungen speichern' : 'Kategorie anlegen'}
                </Button>
            </div>
        </form>
    );
}
