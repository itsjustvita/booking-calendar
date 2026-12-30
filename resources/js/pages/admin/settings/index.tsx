import { CategoryBadge } from '@/components/category-badge';
import { CategoryForm } from '@/components/category-form';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { type UserCategory } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Plus, Settings, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface ListedCategory extends UserCategory {
    users_count: number;
}

export default function AdminSettings({ categories }: { categories: ListedCategory[] }) {
    const [isCreating, setIsCreating] = useState(false);

    const destroy = (category: ListedCategory) => {
        if (confirm(`Kategorie „${category.name}“ löschen?`)) {
            router.delete(route('admin.categories.destroy', category.id), { preserveScroll: true });
        }
    };

    return (
        <AppLayout>
            <Head title="Admin-Einstellungen" />
            <PageHeader title="Admin-Einstellungen" />

            <Card className="glass-card">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                        <CardTitle>
                            <h2>Kategorien</h2>
                        </CardTitle>
                        <p className="text-sm text-white/80">Die Farbe zeigt im Kalender, zu welcher Kategorie ein Gast gehört.</p>
                    </div>
                    <Button variant="light" onClick={() => setIsCreating(true)}>
                        <Plus />
                        Neue Kategorie
                    </Button>
                </CardHeader>
                <CardContent>
                    {categories.length === 0 && <p className="text-sm text-white/80">Es gibt noch keine Kategorien. Legen Sie die erste an.</p>}

                    <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {categories.map((category) => (
                            <li key={category.id} className="flex items-start justify-between gap-3 rounded-lg border border-white/20 bg-white/5 p-4">
                                <div className="flex min-w-0 flex-col items-start gap-2">
                                    <CategoryBadge category={category} />
                                    {category.description && <p className="text-sm break-words text-white/90">{category.description}</p>}
                                    <p className="text-xs text-white/75">{category.users_count} Benutzer</p>
                                </div>
                                <div className="flex shrink-0 gap-2">
                                    <Button variant="glass" size="icon" asChild>
                                        <Link
                                            href={route('admin.categories.edit', category.id)}
                                            title="Bearbeiten"
                                            aria-label={`Kategorie ${category.name} bearbeiten`}
                                        >
                                            <Pencil />
                                        </Link>
                                    </Button>
                                    <Button
                                        variant="glass"
                                        size="icon"
                                        title="Löschen"
                                        aria-label={`Kategorie ${category.name} löschen`}
                                        onClick={() => destroy(category)}
                                        className="text-red-200"
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>

            {/* Weitere Admin-Einstellungen können hier hinzugefügt werden */}
            <Card className="glass-card">
                <CardHeader>
                    <CardTitle>
                        <h2>System-Einstellungen</h2>
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3 pb-4 text-center">
                    <Settings className="size-10 text-white/60" />
                    <p className="text-sm text-white/80">Hier können weitere Admin-Funktionen hinzugefügt werden.</p>
                </CardContent>
            </Card>

            <Dialog open={isCreating} onOpenChange={setIsCreating}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Neue Kategorie</DialogTitle>
                        <DialogDescription className="sr-only">Name, Farbe und Beschreibung der neuen Kategorie</DialogDescription>
                    </DialogHeader>
                    <CategoryForm onSaved={() => setIsCreating(false)} onCancel={() => setIsCreating(false)} />
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
