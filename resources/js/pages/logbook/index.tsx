import { LogbookCard } from '@/components/logbook-card';
import { LogbookNewEntry } from '@/components/logbook-new-entry';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { photoUrl } from '@/lib/logbook';
import { cn, formatCount } from '@/lib/utils';
import { type LogbookEntry } from '@/types';
import { Head, InfiniteScroll } from '@inertiajs/react';
import { Camera, GalleryVertical, Grid3x3, Images, LoaderCircle } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';

interface View {
    /** Only the first photo of every entry, side by side. */
    isGrid: boolean;
    /** The entry that was chosen in the grid. */
    entryId?: number;
}

export default function LogbookIndex({ entries }: { entries: { data: LogbookEntry[] } }) {
    const [{ isGrid, entryId }, setView] = useState<View>({ isGrid: false });

    useLayoutEffect(() => {
        if (entryId) {
            document.getElementById(`eintrag-${entryId}`)?.scrollIntoView();
        }
    }, [entryId]);

    return (
        <AppLayout>
            <Head title="Hüttagram" />
            <PageHeader title="Hüttagram" icon={Camera}>
                {entries.data.length > 0 && (
                    <Button
                        variant="glass"
                        size="icon"
                        title={isGrid ? 'Einträge anzeigen' : 'Übersicht anzeigen'}
                        aria-label={isGrid ? 'Einträge anzeigen' : 'Übersicht anzeigen'}
                        onClick={() => setView({ isGrid: !isGrid })}
                    >
                        {isGrid ? <GalleryVertical /> : <Grid3x3 />}
                    </Button>
                )}
                <LogbookNewEntry />
            </PageHeader>

            {entries.data.length === 0 && (
                <p className="glass-text py-8 text-center">Auf Hüttagram gibt es noch nichts zu sehen. Teilen Sie das erste Foto von der Hütte.</p>
            )}

            <div>
                <InfiniteScroll
                    data="entries"
                    onlyNext
                    preserveUrl
                    buffer={1200}
                    as="ul"
                    className={cn(
                        '-mx-4 sm:mx-0',
                        isGrid ? 'grid grid-cols-3 gap-0.5 sm:gap-1 md:grid-cols-4 lg:grid-cols-6' : 'flex flex-col gap-4 sm:mx-auto sm:w-120',
                    )}
                    next={({ loading, failed, fetch }) => (
                        <div className="flex justify-center pt-4">
                            {loading && <LoaderCircle aria-label="Weitere Einträge werden geladen" className="size-6 animate-spin text-white" />}
                            {failed && !loading && (
                                <Button variant="glass" onClick={() => fetch()}>
                                    Weitere Einträge laden
                                </Button>
                            )}
                        </div>
                    )}
                >
                    {entries.data.map((entry) =>
                        isGrid ? (
                            <GridItem key={entry.id} entry={entry} onOpen={() => setView({ isGrid: false, entryId: entry.id })} />
                        ) : (
                            <li
                                key={entry.id}
                                id={`eintrag-${entry.id}`}
                                className="scroll-mt-4 overflow-hidden border-y border-white/20 bg-slate-950/60 text-white sm:rounded-xl sm:border-x"
                            >
                                <LogbookCard entry={entry} />
                            </li>
                        ),
                    )}
                </InfiniteScroll>
            </div>
        </AppLayout>
    );
}

function GridItem({ entry, onOpen }: { entry: LogbookEntry; onOpen: () => void }) {
    const { photos, user } = entry;

    return (
        <li className="aspect-square">
            <button
                type="button"
                aria-label={`Eintrag von ${user.name} mit ${formatCount(photos.length, 'Foto', 'Fotos')} öffnen`}
                onClick={onOpen}
                className="group relative block size-full cursor-pointer bg-black/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
            >
                <img src={photoUrl(photos[0], 'small')} alt="" loading="lazy" className="size-full object-cover group-hover:opacity-85" />
                {photos.length > 1 && <Images className="absolute top-1.5 right-1.5 size-6 rounded-full bg-black/60 p-1 text-white" />}
            </button>
        </li>
    );
}
