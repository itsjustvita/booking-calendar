import { SelectField, TextField } from '@/components/form-fields';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { type User, type UserCategory } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface UserFormProps {
    /** The account to change. Without it, a new one is created. */
    user?: User;
    categories: UserCategory[];
}

/** The select component does not accept an empty value. */
const NO_CATEGORY = 'none';

export function UserForm({ user, categories }: UserFormProps) {
    const { data, setData, post, put, transform, processing, errors } = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        password: '',
        password_confirmation: '',
        role: user?.role ?? 'user',
        category_id: user?.category?.id.toString() ?? NO_CATEGORY,
        is_active: user?.is_active ?? true,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        transform((data) => ({ ...data, category_id: data.category_id === NO_CATEGORY ? null : data.category_id }));

        if (user) {
            put(route('admin.users.update', user.id));
        } else {
            post(route('admin.users.store'));
        }
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-5">
            <TextField
                id="name"
                label="Name"
                value={data.name}
                onChange={(event) => setData('name', event.target.value)}
                autoComplete="off"
                maxLength={255}
                required
                error={errors.name}
            />
            <TextField
                id="email"
                label="E-Mail-Adresse"
                type="email"
                value={data.email}
                onChange={(event) => setData('email', event.target.value)}
                autoComplete="off"
                maxLength={255}
                required
                error={errors.email}
            />

            {!user && (
                <div className="grid gap-5 sm:grid-cols-2">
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
                </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
                <SelectField
                    id="role"
                    label="Rolle"
                    value={data.role}
                    onValueChange={(role) => setData('role', role)}
                    options={[
                        { value: 'user', label: 'Benutzer' },
                        { value: 'admin', label: 'Administrator' },
                    ]}
                    error={errors.role}
                />
                <SelectField
                    id="category_id"
                    label="Kategorie"
                    value={data.category_id}
                    onValueChange={(category) => setData('category_id', category)}
                    options={[{ value: NO_CATEGORY, label: 'Keine Kategorie' }, ...categories.map(toOption)]}
                    error={errors.category_id}
                />
            </div>

            <div className="flex items-start gap-3">
                <Checkbox
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(checked) => setData('is_active', checked === true)}
                    aria-describedby="is_active-hinweis"
                />
                <div className="flex flex-col gap-1">
                    <Label htmlFor="is_active">Konto ist aktiv</Label>
                    <p id="is_active-hinweis" className="text-sm text-white/80">
                        Nur mit einem aktiven Konto ist die Anmeldung möglich.
                    </p>
                    <InputError message={errors.is_active} />
                </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="glass" asChild>
                    <Link href={route('admin.users.index')}>Abbrechen</Link>
                </Button>
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird gespeichert …' : user ? 'Änderungen speichern' : 'Benutzer anlegen'}
                </Button>
            </div>
        </form>
    );
}

function toOption(category: UserCategory) {
    return {
        value: String(category.id),
        label: (
            <>
                <span className="size-3 rounded-full" style={{ backgroundColor: category.color }} />
                {category.name}
            </>
        ),
    };
}
