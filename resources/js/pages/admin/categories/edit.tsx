import { CategoryForm } from '@/components/category-form';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type UserCategory } from '@/types';
import { Head, router } from '@inertiajs/react';

export default function EditCategory({ category }: { category: UserCategory }) {
    return (
        <AppLayout>
            <Head title="Kategorie bearbeiten" />
            <PageHeader title="Kategorie bearbeiten" back={{ href: route('admin.settings.index'), label: 'Admin-Einstellungen' }} />

            <Card className="glass-card w-full max-w-2xl">
                <CardContent>
                    <CategoryForm category={category} onCancel={() => router.visit(route('admin.settings.index'))} />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
