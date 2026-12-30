import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { type ComponentProps } from 'react';

export default function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
    return (
        <Link
            className={cn('text-white underline decoration-white/50 underline-offset-4 transition-colors hover:decoration-white', className)}
            {...props}
        />
    );
}
