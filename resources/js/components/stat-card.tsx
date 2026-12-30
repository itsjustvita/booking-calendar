import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

interface StatCardProps {
    title: string;
    value: ReactNode;
    hint?: ReactNode;
    icon?: LucideIcon;
}

export function StatCard({ title, value, hint, icon: Icon }: StatCardProps) {
    return (
        <Card className="glass-card gap-2 py-4 sm:py-5">
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 sm:px-5">
                <CardTitle className="text-sm leading-tight font-medium">{title}</CardTitle>
                {Icon && <Icon className="size-4 shrink-0 text-white/70" />}
            </CardHeader>
            <CardContent className="px-4 sm:px-5">
                <p className="text-2xl font-semibold tabular-nums">{value}</p>
                {hint && <p className="text-xs text-white/80">{hint}</p>}
            </CardContent>
        </Card>
    );
}
