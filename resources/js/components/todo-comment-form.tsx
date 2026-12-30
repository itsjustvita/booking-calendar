import { TextAreaField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface TodoCommentFormProps {
    method: 'post' | 'put';
    url: string;
    label: string;
    submitLabel: string;
    text?: string;
    onSaved?: () => void;
    onCancel?: () => void;
}

export function TodoCommentForm({ method, url, label, submitLabel, text = '', onSaved, onCancel }: TodoCommentFormProps) {
    const { data, setData, submit, processing, errors, reset } = useForm({ kommentar: text });

    const save = (event: FormEvent) => {
        event.preventDefault();
        submit(method, url, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onSaved?.();
            },
        });
    };

    return (
        <form onSubmit={save} className="flex flex-col gap-4">
            <TextAreaField
                id="kommentar"
                label={label}
                value={data.kommentar}
                onChange={(event) => setData('kommentar', event.target.value)}
                maxLength={1000}
                rows={3}
                required
                error={errors.kommentar}
            />
            <div className="flex flex-wrap justify-end gap-2">
                {onCancel && (
                    <Button type="button" variant="glass" onClick={onCancel} disabled={processing}>
                        Abbrechen
                    </Button>
                )}
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird gespeichert …' : submitLabel}
                </Button>
            </div>
        </form>
    );
}
