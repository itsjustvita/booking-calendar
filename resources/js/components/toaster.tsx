import { type Toast } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const VISIBLE_FOR = 5000;

/**
 * Show the message of the last action. A success disappears on its own, an error stays until it is closed.
 */
export function Toaster() {
    const { flash } = usePage();
    const [toast, setToast] = useState<Toast | null>(flash.toast ?? null);

    // As long as the page stays the same, messages come with this event. In usePage(), the next change of the page can already have replaced them.
    useEffect(
        () =>
            router.on('flash', ({ detail: { flash } }) => {
                if (flash.toast) {
                    setToast({ ...flash.toast });
                }
            }),
        [],
    );

    // Without this nothing at all would happen when a request gets lost, for example in a dead spot.
    useEffect(
        () =>
            router.on('networkError', (event) => {
                event.preventDefault();
                setToast({ type: 'error', message: 'Das hat nicht geklappt. Bitte prüfen Sie Ihre Verbindung und versuchen Sie es noch einmal.' });
            }),
        [],
    );

    // While a new version starts, the server answers instead of the app. Its page would open in a window that stays.
    useEffect(
        () =>
            router.on('httpException', (event) => {
                if ([502, 503, 504].includes(event.detail.response.status)) {
                    event.preventDefault();
                    setToast({ type: 'error', message: 'Die App ist gerade nicht erreichbar. Bitte versuchen Sie es gleich noch einmal.' });
                }
            }),
        [],
    );

    useEffect(() => {
        if (toast?.type !== 'success') {
            return;
        }

        const timer = setTimeout(() => setToast(null), VISIBLE_FOR);

        return () => clearTimeout(timer);
    }, [toast]);

    return (
        <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-60 flex justify-center sm:justify-end">
            {toast && (
                <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-lg border border-white/20 bg-slate-900 px-4 py-3 text-sm text-white shadow-xl animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
                    {toast.type === 'success' ? (
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                    ) : (
                        <CircleAlert className="mt-0.5 size-4 shrink-0 text-red-300" />
                    )}
                    <p>{toast.message}</p>
                    <button
                        type="button"
                        aria-label="Meldung schließen"
                        onClick={() => setToast(null)}
                        className="-mr-1 rounded p-0.5 text-white/70 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            )}
        </div>
    );
}
