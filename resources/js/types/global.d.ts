import type { Toast } from '@/types';
import type { route as routeFn } from 'ziggy-js';

declare global {
    const route: typeof routeFn;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        flashDataType: { toast?: Toast; accessLink?: string };
    }
}
