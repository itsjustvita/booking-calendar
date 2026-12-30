import { AppContent } from '@/components/app-content';
import { AppHeader } from '@/components/app-header';
import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/toaster';
import type { PropsWithChildren } from 'react';

export default function AppHeaderLayout({ children }: PropsWithChildren) {
    return (
        <>
            <AppShell>
                <AppHeader />
                <AppContent>{children}</AppContent>
            </AppShell>
            <Toaster />
        </>
    );
}
