import { TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface NewPasswordFormProps {
    /** The address the password is sent to. */
    action: string;
    token: string;
    email: string;
    submitLabel: string;
}

/** Choose a password with a personal link, at the first login or after forgetting the old one. */
export function NewPasswordForm({ action, token, email, submitLabel }: NewPasswordFormProps) {
    const { data, setData, post, processing, errors, reset } = useForm({ token, email, password: '', password_confirmation: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(action, { onError: () => reset('password', 'password_confirmation') });
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <TextField id="email" label="E-Mail-Adresse" type="email" autoComplete="username" value={data.email} readOnly error={errors.email} />
            <TextField
                id="password"
                label="Passwort"
                type="password"
                autoComplete="new-password"
                value={data.password}
                onChange={(event) => setData('password', event.target.value)}
                minLength={8}
                required
                autoFocus
                error={errors.password}
            />
            <TextField
                id="password_confirmation"
                label="Passwort wiederholen"
                type="password"
                autoComplete="new-password"
                value={data.password_confirmation}
                onChange={(event) => setData('password_confirmation', event.target.value)}
                required
                error={errors.password_confirmation}
            />
            <Button type="submit" variant="light" disabled={processing}>
                {processing ? 'Wird gespeichert …' : submitLabel}
            </Button>
        </form>
    );
}
