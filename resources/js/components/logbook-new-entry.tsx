import { TextAreaField } from '@/components/form-fields';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { shrinkPhoto } from '@/lib/shrink-photo';
import { useForm } from '@inertiajs/react';
import { ImagePlus, LoaderCircle, Plus, X } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';

const MAX_PHOTOS = 10;

/** The button for a new entry. First the photos are chosen, then the dialog asks for the text. */
export function LogbookNewEntry() {
    const chooser = useRef<HTMLInputElement>(null);
    const preparation = useRef(new AbortController());
    const [isOpen, setIsOpen] = useState(false);
    const [waiting, setWaiting] = useState(0);
    const [notices, setNotices] = useState<string[]>([]);
    const { data, setData, post, cancel, processing, progress, errors, reset, clearErrors } = useForm<{ text: string; photos: File[] }>({
        text: '',
        photos: [],
    });
    const photoError = Object.entries(errors).find(([field]) => field.startsWith('photos'))?.[1];
    /** From here on, the server has everything and publishes it. */
    const isSaving = progress?.percentage === 100;

    const choose = async (event: ChangeEvent<HTMLInputElement>) => {
        const chosen = [...(event.target.files ?? [])];
        event.target.value = ''; // Otherwise the same photo could not be chosen a second time.

        if (chosen.length === 0) {
            return;
        }

        const photos = chosen.slice(0, MAX_PHOTOS - data.photos.length);
        const { signal } = preparation.current;

        clearErrors();
        setNotices(
            photos.length < chosen.length ? [`Ein Eintrag kann höchstens ${MAX_PHOTOS} Fotos haben. Die übrigen wurden nicht übernommen.`] : [],
        );
        setWaiting(photos.length);
        setIsOpen(true);

        // One after the other, because many large photos at once are too much for some phones.
        for (const photo of photos) {
            const smaller = await shrinkPhoto(photo).catch(() => null);

            if (signal.aborted) {
                return;
            }

            setWaiting((waiting) => waiting - 1);

            if (smaller) {
                setData((data) => ({ ...data, photos: [...data.photos, smaller] }));
            } else {
                setNotices((notices) => [...notices, `„${photo.name}“ lässt sich nicht öffnen. Bitte wählen Sie ein anderes Foto.`]);
            }
        }
    };

    const close = () => {
        preparation.current.abort();
        preparation.current = new AbortController();
        cancel();
        setIsOpen(false);
        setWaiting(0);
        reset();
    };

    const share = (event: FormEvent) => {
        event.preventDefault();
        // After that the list starts again, with the new entry at the top.
        post(route('logbook.store'), { preserveState: 'errors', preserveScroll: 'errors' });
    };

    return (
        <>
            <Button variant="light" onClick={() => chooser.current?.click()}>
                <ImagePlus />
                Neuer Eintrag
            </Button>
            <input ref={chooser} type="file" accept="image/*" multiple hidden aria-label="Fotos auswählen" onChange={choose} />

            <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && close()}>
                <DialogContent
                    className="outline-none"
                    onInteractOutside={(event) => event.preventDefault()}
                    onOpenAutoFocus={(event) => {
                        // In the text field, the cursor would open the keyboard of the phone, which covers the photos.
                        event.preventDefault();
                        (event.currentTarget as HTMLElement).focus();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>Neuer Eintrag</DialogTitle>
                        <DialogDescription>Alle, die sich in der Hüttenapp anmelden können, sehen Ihre Fotos.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={share} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <ul aria-label="Ausgewählte Fotos" className="grid grid-cols-4 gap-2">
                                {data.photos.map((photo, index) => (
                                    <Preview
                                        key={index}
                                        photo={photo}
                                        label={`Foto ${index + 1}`}
                                        onRemove={() => {
                                            setNotices([]);
                                            setData('photos', data.photos.toSpliced(index, 1));
                                        }}
                                        disabled={processing}
                                    />
                                ))}
                                {Array.from({ length: waiting }, (_, index) => (
                                    <li key={`wartet-${index}`} className="flex aspect-square items-center justify-center rounded-md bg-white/10">
                                        <LoaderCircle className="size-5 animate-spin text-white/70" />
                                    </li>
                                ))}
                                {waiting === 0 && data.photos.length < MAX_PHOTOS && (
                                    <li>
                                        <button
                                            type="button"
                                            aria-label="Weitere Fotos auswählen"
                                            title="Weitere Fotos auswählen"
                                            onClick={() => chooser.current?.click()}
                                            disabled={processing}
                                            className="flex aspect-square w-full cursor-pointer items-center justify-center rounded-md border border-dashed border-white/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50"
                                        >
                                            <Plus className="size-6" />
                                        </button>
                                    </li>
                                )}
                            </ul>
                            <div aria-live="polite" className="flex flex-col gap-1">
                                {[...notices, photoError].map((message, index) => (
                                    <InputError key={index} message={message} />
                                ))}
                            </div>
                        </div>

                        <TextAreaField
                            id="text"
                            label="Text (optional)"
                            value={data.text}
                            onChange={(event) => setData('text', event.target.value)}
                            maxLength={2000}
                            rows={3}
                            disabled={processing}
                            error={errors.text}
                        />

                        <div className="flex flex-wrap justify-end gap-2">
                            <Button type="button" variant="glass" onClick={close} disabled={isSaving}>
                                Abbrechen
                            </Button>
                            <Button
                                type="submit"
                                variant="light"
                                disabled={processing || waiting > 0 || data.photos.length === 0}
                                className="tabular-nums"
                            >
                                {!processing && 'Teilen'}
                                {processing && (isSaving ? 'Wird gespeichert …' : `Lädt hoch … ${progress?.percentage ?? 0} %`)}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

interface PreviewProps {
    photo: File;
    label: string;
    onRemove: () => void;
    disabled: boolean;
}

function Preview({ photo, label, onRemove, disabled }: PreviewProps) {
    const [url, setUrl] = useState<string>();

    useEffect(() => {
        const url = URL.createObjectURL(photo);
        setUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [photo]);

    return (
        <li className="relative aspect-square overflow-hidden rounded-md bg-white/10">
            {url && <img src={url} alt={label} className="size-full object-cover" />}
            <button
                type="button"
                aria-label={`${label} entfernen`}
                title={`${label} entfernen`}
                onClick={onRemove}
                disabled={disabled}
                className="absolute top-0 right-0 cursor-pointer p-1.5 focus-visible:outline-2 focus-visible:outline-white disabled:hidden"
            >
                <span className="flex size-6 items-center justify-center rounded-full bg-black/70 hover:bg-black">
                    <X className="size-3.5" />
                </span>
            </button>
        </li>
    );
}
