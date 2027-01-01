import { TextField } from '@/components/form-fields';
import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { type SharedData } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { useRef, type FormEvent } from 'react';

export default function DeleteUser() {
    const { user } = usePage<SharedData>().props.auth;
    const losses =
        user.role === 'admin'
            ? 'Buchungen, To-Dos, Hüttagram-Einträge, Kommentare und selbst angelegten Kategorien'
            : 'Buchungen, To-Dos, Hüttagram-Einträge und Kommentare';
    const passwordInput = useRef<HTMLInputElement>(null);
    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({ password: '' });

    const deleteUser = (event: FormEvent) => {
        event.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const clear = () => {
        clearErrors();
        reset();
    };

    return (
        <div className="space-y-6">
            <HeadingSmall title="Konto löschen" description="Ihr Konto mit allem, was dazugehört, endgültig löschen" />
            <div className="flex flex-col items-start gap-4 rounded-xl border border-red-300/50 bg-red-500/20 p-6 text-sm text-white backdrop-blur-xl">
                <p>Ihre {losses} werden mitgelöscht. Das lässt sich nicht rückgängig machen.</p>

                <Dialog onOpenChange={(open) => !open && clear()}>
                    <DialogTrigger asChild>
                        <Button variant="destructive">Konto löschen</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Konto endgültig löschen?</DialogTitle>
                            <DialogDescription>Ihre {losses} werden mitgelöscht. Geben Sie zur Bestätigung Ihr Passwort ein.</DialogDescription>
                        </DialogHeader>
                        <form className="flex flex-col gap-5" onSubmit={deleteUser}>
                            <TextField
                                id="password"
                                label="Passwort"
                                type="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(event) => setData('password', event.target.value)}
                                autoComplete="current-password"
                                required
                                error={errors.password}
                            />
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button type="button" variant="glass">
                                        Abbrechen
                                    </Button>
                                </DialogClose>
                                <Button type="submit" variant="destructive" disabled={processing}>
                                    {processing ? 'Wird gelöscht …' : 'Konto löschen'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}
