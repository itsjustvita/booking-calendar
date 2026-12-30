import { TextField } from '@/components/form-fields';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({ name: '', email: '', password: '', password_confirmation: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <AuthLayout title="Konto anlegen" description="Ein Administrator schaltet Ihr Konto frei. Danach können Sie sich anmelden.">
            <Head title="Konto anlegen" />

            <form className="flex flex-col gap-5" onSubmit={submit}>
                <TextField
                    id="name"
                    label="Name"
                    autoComplete="name"
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                    required
                    autoFocus
                    error={errors.name}
                />
                <TextField
                    id="email"
                    label="E-Mail-Adresse"
                    type="email"
                    autoComplete="email"
                    value={data.email}
                    onChange={(event) => setData('email', event.target.value)}
                    required
                    error={errors.email}
                />
                <TextField
                    id="password"
                    label="Passwort"
                    type="password"
                    autoComplete="new-password"
                    value={data.password}
                    onChange={(event) => setData('password', event.target.value)}
                    minLength={8}
                    required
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
                    {processing ? 'Wird angelegt …' : 'Konto anlegen'}
                </Button>
                <p className="text-center text-sm text-white/80">
                    Sie haben schon ein Konto? <TextLink href={route('login')}>Anmelden</TextLink>
                </p>
            </form>
        </AuthLayout>
    );
}
