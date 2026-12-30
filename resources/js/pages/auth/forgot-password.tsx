import { TextField } from '@/components/form-fields';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('password.email'));
    };

    return (
        <AuthLayout
            title="Passwort vergessen"
            description="Geben Sie Ihre E-Mail-Adresse ein. Sie bekommen dann einen Link, mit dem Sie ein neues Passwort festlegen."
            status={status}
        >
            <Head title="Passwort vergessen" />

            <form onSubmit={submit} className="flex flex-col gap-5">
                <TextField
                    id="email"
                    label="E-Mail-Adresse"
                    type="email"
                    autoComplete="email"
                    value={data.email}
                    onChange={(event) => setData('email', event.target.value)}
                    required
                    autoFocus
                    error={errors.email}
                />
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird geschickt …' : 'Link schicken'}
                </Button>
                <TextLink href={route('login')} className="self-center text-sm">
                    Zurück zur Anmeldung
                </TextLink>
            </form>
        </AuthLayout>
    );
}
