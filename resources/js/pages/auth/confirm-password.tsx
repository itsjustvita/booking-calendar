import { TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({ password: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('password.confirm'), { onFinish: () => reset('password') });
    };

    return (
        <AuthLayout title="Passwort bestätigen" description="Dieser Bereich ist besonders geschützt. Geben Sie dafür Ihr Passwort noch einmal ein.">
            <Head title="Passwort bestätigen" />

            <form onSubmit={submit} className="flex flex-col gap-5">
                <TextField
                    id="password"
                    label="Passwort"
                    type="password"
                    autoComplete="current-password"
                    value={data.password}
                    onChange={(event) => setData('password', event.target.value)}
                    required
                    autoFocus
                    error={errors.password}
                />
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird geprüft …' : 'Bestätigen'}
                </Button>
            </form>
        </AuthLayout>
    );
}
