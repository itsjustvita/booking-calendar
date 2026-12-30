import { TextField } from '@/components/form-fields';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UserForm } from '@/components/user-form';
import AppLayout from '@/layouts/app-layout';
import { type User, type UserCategory } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function EditUser({ user, categories }: { user: User; categories: UserCategory[] }) {
    return (
        <AppLayout>
            <Head title={`${user.name} bearbeiten`} />
            <PageHeader title={`${user.name} bearbeiten`} back={{ href: route('admin.users.index'), label: 'Alle Benutzer' }} />

            <div className="grid items-start gap-4 lg:grid-cols-3">
                <Card className="glass-card lg:col-span-2">
                    <CardHeader>
                        <CardTitle>
                            <h2>Daten</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <UserForm user={user} categories={categories} />
                    </CardContent>
                </Card>

                <Card className="glass-card">
                    <CardHeader>
                        <CardTitle>
                            <h2>Neues Passwort</h2>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <PasswordForm user={user} />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

function PasswordForm({ user }: { user: User }) {
    const { data, setData, patch, processing, errors, reset } = useForm({ password: '', password_confirmation: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        patch(route('admin.users.update-password', user.id), { preserveScroll: true, onSuccess: () => reset() });
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <TextField
                id="password"
                label="Passwort"
                type="password"
                value={data.password}
                onChange={(event) => setData('password', event.target.value)}
                autoComplete="new-password"
                required
                error={errors.password}
            />
            <TextField
                id="password_confirmation"
                label="Passwort wiederholen"
                type="password"
                value={data.password_confirmation}
                onChange={(event) => setData('password_confirmation', event.target.value)}
                autoComplete="new-password"
                required
                error={errors.password_confirmation}
            />
            <Button type="submit" variant="light" disabled={processing} className="self-end">
                {processing ? 'Wird gespeichert …' : 'Passwort ändern'}
            </Button>
        </form>
    );
}
