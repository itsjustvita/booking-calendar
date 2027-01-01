import { Button } from '@/components/ui/button';
import { Link } from '@inertiajs/react';
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

interface PageHeaderProps {
    title: string;
    icon?: LucideIcon;
    description?: string;
    /** The page one level above. */
    back?: { href: string; label: string };
    /** The actions of the page. */
    children?: ReactNode;
}

export function PageHeader({ title, icon: Icon, description, back, children }: PageHeaderProps) {
    return (
        <header className="flex flex-col items-start gap-2">
            {back && (
                <Button variant="ghost" size="sm" asChild className="-ml-2.5 text-white/90 hover:bg-white/20 hover:text-white">
                    <Link href={back.href}>
                        <ArrowLeft />
                        {back.label}
                    </Link>
                </Button>
            )}
            <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <h1 className="glass-heading text-2xl font-bold tracking-tight break-words sm:text-3xl">
                        {Icon && <Icon className="mr-2 inline size-7 align-[-0.17em] drop-shadow-md sm:size-8" />}
                        {title}
                    </h1>
                    {description && <p className="glass-text text-sm">{description}</p>}
                </div>
                {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
            </div>
        </header>
    );
}
