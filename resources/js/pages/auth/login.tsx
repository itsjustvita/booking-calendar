import { TextField } from '@/components/form-fields';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm({ email: '', password: '', remember: false });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <AuthLayout title="Zum Hüttenkalender anmelden" description="Geben Sie Ihre E-Mail-Adresse und Ihr Passwort ein." status={status}>
            <Head title="Anmelden" />

            <form className="flex flex-col gap-5" onSubmit={submit}>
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
                <TextField
                    id="password"
                    label="Passwort"
                    type="password"
                    autoComplete="current-password"
                    value={data.password}
                    onChange={(event) => setData('password', event.target.value)}
                    required
                    error={errors.password}
                />
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 text-sm">
                    <div className="flex items-center gap-2">
                        <Checkbox id="remember" checked={data.remember} onCheckedChange={(checked) => setData('remember', checked === true)} />
                        <Label htmlFor="remember">Angemeldet bleiben</Label>
                    </div>
                    {canResetPassword && <TextLink href={route('password.request')}>Passwort vergessen?</TextLink>}
                </div>
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird angemeldet …' : 'Anmelden'}
                </Button>
            </form>

            <p className="mt-6 text-sm text-white/80">Zum ersten Mal hier? Öffnen Sie den Zugangslink, den Sie vom Administrator bekommen haben.</p>
        </AuthLayout>
    );
}
