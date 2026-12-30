import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { UserForm } from '@/components/user-form';
import AppLayout from '@/layouts/app-layout';
import { type UserCategory } from '@/types';
import { Head } from '@inertiajs/react';

export default function CreateUser({ categories }: { categories: UserCategory[] }) {
    return (
        <AppLayout>
            <Head title="Neuer Benutzer" />
            <PageHeader title="Neuer Benutzer" back={{ href: route('admin.users.index'), label: 'Alle Benutzer' }} />

            <Card className="glass-card w-full max-w-2xl">
                <CardContent>
                    <UserForm categories={categories} />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
