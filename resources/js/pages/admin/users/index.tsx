import { AccessLinkDialog, type AccessLinkView } from '@/components/access-link-dialog';
import { CategoryBadge } from '@/components/category-badge';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useDialogView, type DialogState } from '@/hooks/use-dialog-view';
import AppLayout from '@/layouts/app-layout';
import { formatCount, formatGermanDate } from '@/lib/utils';
import { type SharedData, type User } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Eye, KeyRound, Mail, Pencil, Plus, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { useState } from 'react';

interface ListedUser extends User {
    has_password: boolean;
    bookings_count: number;
    created_todos_count: number;
    todo_comments_count: number;
    created_categories_count: number;
    logbook_entries_count: number;
    logbook_comments_count: number;
}

export default function UserIndex({ users }: { users: ListedUser[] }) {
    const [search, setSearch] = useState('');
    const deletion = useDialogView<ListedUser>();
    const access = useDialogView<AccessLinkView>();

    const term = search.trim().toLowerCase();
    const matches = users.filter(({ name, email }) => `${name} ${email}`.toLowerCase().includes(term));
    const inactive = users.filter((user) => !user.is_active).length;
    const withoutPassword = users.filter((user) => user.is_active && !user.has_password);

    const sendAccessLinks = () => {
        if (
            confirm(
                `${formatCount(withoutPassword.length, 'Benutzer bekommt', 'Benutzer bekommen')} eine E-Mail mit dem Zugangslink. Jetzt verschicken?`,
            )
        ) {
            router.post(route('admin.access-links.send'), { users: withoutPassword.map((user) => user.id) }, { preserveScroll: true });
        }
    };

    return (
        <AppLayout>
            <Head title="Benutzerverwaltung" />
            <PageHeader title="Benutzerverwaltung">
                <Button variant="light" asChild>
                    <Link href={route('admin.users.create')}>
                        <Plus />
                        Neuer Benutzer
                    </Link>
                </Button>
            </PageHeader>

            <Card className="glass-card">
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-1">
                        <CardTitle>
                            <h2>{users.length} Benutzer</h2>
                        </CardTitle>
                        {inactive > 0 && (
                            <p className="text-sm text-white/80">{formatCount(inactive, 'Konto ist', 'Konten sind')} nicht freigeschaltet.</p>
                        )}
                    </div>
                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/70" />
                        <Input
                            type="search"
                            aria-label="Benutzer suchen"
                            placeholder="Name oder E-Mail"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            className="pl-9"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    {withoutPassword.length > 0 && (
                        <div className="mb-2 flex flex-col gap-3 rounded-lg border border-white/20 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-white/90">
                                {formatCount(withoutPassword.length, 'Benutzer hat', 'Benutzer haben')} noch kein Passwort. Es wird über einen
                                persönlichen Zugangslink festgelegt.
                            </p>
                            <Button variant="light" onClick={sendAccessLinks} className="sm:shrink-0">
                                <Mail />
                                Zugangslinks verschicken
                            </Button>
                        </div>
                    )}
                    {matches.length === 0 && <p className="py-4 text-sm text-white/80">Kein Benutzer passt zu „{search.trim()}“.</p>}

                    <ul className="divide-y divide-white/15">
                        {matches.map((user) => (
                            <UserRow key={user.id} user={user} onAccessLink={() => access.show({ user })} onDelete={() => deletion.show(user)} />
                        ))}
                    </ul>
                </CardContent>
            </Card>

            <AccessLinkDialog dialog={access} />
            <DeleteUserDialog dialog={deletion} />
        </AppLayout>
    );
}

function toggleActive(user: User) {
    router.patch(route('admin.users.toggle-active', user.id), {}, { preserveScroll: true });
}

interface UserRowProps {
    user: ListedUser;
    onAccessLink: () => void;
    onDelete: () => void;
}

function UserRow({ user, onAccessLink, onDelete }: UserRowProps) {
    const isOwnAccount = usePage<SharedData>().props.auth.user.id === user.id;

    return (
        <li className="flex flex-col gap-3 py-4 last:pb-0 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold break-words">{user.name}</h3>
                    {isOwnAccount && <Badge className="border-white/30 bg-white/15 text-white">Ihr Konto</Badge>}
                    {!user.is_active && <Badge className="border-amber-300/40 bg-amber-500/25 text-amber-100">Inaktiv</Badge>}
                    {!user.has_password && <Badge className="border-amber-300/40 bg-amber-500/25 text-amber-100">Noch kein Passwort</Badge>}
                    {user.role === 'admin' && <Badge className="border-white/30 bg-white/15 text-white">Administrator</Badge>}
                    {user.category && <CategoryBadge category={user.category} />}
                </div>
                <p className="text-sm break-all text-white/80">{user.email}</p>
                <p className="text-xs text-white/70">
                    {formatCount(user.bookings_count, 'Buchung', 'Buchungen')}, angelegt am {formatGermanDate(user.created_at)}
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">
                {!user.is_active && (
                    <Button variant="light" onClick={() => toggleActive(user)}>
                        <UserCheck />
                        Freischalten
                    </Button>
                )}
                {user.is_active && !user.has_password && (
                    <Button variant="glass" onClick={onAccessLink}>
                        <KeyRound />
                        Zugangslink
                    </Button>
                )}
                <Button variant="glass" size="icon" asChild>
                    <Link href={route('admin.users.show', user.id)} title="Ansehen" aria-label={`${user.name} ansehen`}>
                        <Eye />
                    </Link>
                </Button>
                <Button variant="glass" size="icon" asChild>
                    <Link href={route('admin.users.edit', user.id)} title="Bearbeiten" aria-label={`${user.name} bearbeiten`}>
                        <Pencil />
                    </Link>
                </Button>
                {user.is_active && !isOwnAccount && (
                    <Button
                        variant="glass"
                        size="icon"
                        title="Deaktivieren"
                        aria-label={`${user.name} deaktivieren`}
                        onClick={() => toggleActive(user)}
                    >
                        <UserX />
                    </Button>
                )}
                {!isOwnAccount && (
                    <Button
                        variant="glass"
                        size="icon"
                        title="Löschen"
                        aria-label={`${user.name} löschen`}
                        onClick={onDelete}
                        className="text-red-200"
                    >
                        <Trash2 />
                    </Button>
                )}
            </div>
        </li>
    );
}

function DeleteUserDialog({ dialog: { view: user, isOpen, close } }: { dialog: DialogState<ListedUser> }) {
    const [processing, setProcessing] = useState(false);

    if (!user) {
        return null;
    }

    const belongings = [
        user.bookings_count && formatCount(user.bookings_count, 'Buchung', 'Buchungen'),
        user.created_todos_count && `${formatCount(user.created_todos_count, 'To-Do', 'To-Dos')} mit allen Kommentaren`,
        user.todo_comments_count && `${formatCount(user.todo_comments_count, 'Kommentar', 'Kommentare')} mit allen Antworten`,
        user.logbook_entries_count &&
            `${formatCount(user.logbook_entries_count, 'Eintrag', 'Einträge')} auf Hüttagram mit allen Fotos und Kommentaren`,
        user.logbook_comments_count && `${formatCount(user.logbook_comments_count, 'Kommentar', 'Kommentare')} auf Hüttagram`,
        user.created_categories_count &&
            `${formatCount(user.created_categories_count, 'Kategorie', 'Kategorien')}, auch bei den Benutzern, die sie haben`,
    ].filter(Boolean);

    const destroy = () => {
        router.delete(route('admin.users.destroy', user.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: close,
            onFinish: () => setProcessing(false),
        });
    };

    const deactivate = () => {
        close();
        toggleActive(user);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Benutzer löschen?</DialogTitle>
                    <DialogDescription>
                        {belongings.length > 0
                            ? `Mit dem Konto von ${user.name} wird endgültig gelöscht:`
                            : `Das Konto von ${user.name} wird endgültig gelöscht. Es gehören keine Buchungen, To-Dos, Hüttagram-Einträge oder Kategorien dazu.`}
                    </DialogDescription>
                </DialogHeader>

                {belongings.length > 0 && (
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                        {belongings.map((belonging) => (
                            <li key={belonging}>{belonging}</li>
                        ))}
                    </ul>
                )}

                {user.is_active && (
                    <p className="text-sm text-white/80">
                        Wenn sich {user.name} nur nicht mehr anmelden soll, deaktivieren Sie das Konto. Dann bleibt alles erhalten.
                    </p>
                )}

                <DialogFooter className="sm:flex-wrap">
                    <Button variant="glass" onClick={close} disabled={processing}>
                        Abbrechen
                    </Button>
                    {user.is_active && (
                        <Button variant="light" onClick={deactivate} disabled={processing}>
                            <UserX />
                            Konto deaktivieren
                        </Button>
                    )}
                    <Button variant="destructive" onClick={destroy} disabled={processing}>
                        <Trash2 />
                        {processing ? 'Wird gelöscht …' : 'Endgültig löschen'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
