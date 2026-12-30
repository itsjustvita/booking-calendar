import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { type DialogState } from '@/hooks/use-dialog-view';
import { type User } from '@/types';
import { router } from '@inertiajs/react';
import { Check, Copy, Link2, Mail } from 'lucide-react';
import { useRef, useState } from 'react';

export interface AccessLinkView {
    user: User;
    /** The new link. It can only be shown right after it was created, because the server does not keep it. */
    link?: string;
}

/** Lets an administrator send a user the link for the first login, or copy it to pass it on another way. */
export function AccessLinkDialog({ dialog: { view, isOpen, show, close } }: { dialog: DialogState<AccessLinkView> }) {
    const input = useRef<HTMLInputElement>(null);
    const [copiedLink, setCopiedLink] = useState<string>();
    const [processing, setProcessing] = useState(false);

    if (!view) {
        return null;
    }

    const { user, link } = view;
    const isCopied = copiedLink !== undefined && copiedLink === link;
    const options = { preserveScroll: true, onStart: () => setProcessing(true), onFinish: () => setProcessing(false) };

    const send = () => router.post(route('admin.access-links.send'), { users: [user.id] }, { ...options, onSuccess: close });

    const createLink = () =>
        router.post(
            route('admin.users.access-link', user.id),
            {},
            { ...options, onFlash: ({ accessLink }) => accessLink && show({ user, link: accessLink }) },
        );

    const copy = async () => {
        // Without HTTPS the browser offers no clipboard. Then the link is at least selected.
        input.current?.select();

        if (navigator.clipboard && link) {
            await navigator.clipboard.writeText(link);
            setCopiedLink(link);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Zugangslink für {user.name}</DialogTitle>
                    <DialogDescription>
                        Wer den Link öffnet, legt das Passwort für dieses Konto fest. Er gilt 30 Tage und nur einmal. Ein neuer Link ersetzt den
                        vorigen.
                    </DialogDescription>
                </DialogHeader>

                {link && <Input ref={input} aria-label="Zugangslink" value={link} readOnly onFocus={(event) => event.target.select()} />}

                <DialogFooter className="sm:flex-wrap">
                    {link ? (
                        <Button variant="light" onClick={copy}>
                            {isCopied ? <Check /> : <Copy />}
                            {isCopied ? 'Kopiert' : 'Link kopieren'}
                        </Button>
                    ) : (
                        <>
                            <Button variant="glass" onClick={createLink} disabled={processing}>
                                <Link2 />
                                Link anzeigen
                            </Button>
                            <Button variant="light" onClick={send} disabled={processing}>
                                <Mail />
                                {processing ? 'Einen Moment …' : 'Per E-Mail schicken'}
                            </Button>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
