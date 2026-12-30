import { router } from '@inertiajs/react';

const OUTDATED_AFTER = 5 * 60 * 1000;

/**
 * Load the current state when somebody returns to the app after a while.
 * On a home screen it stays open for days, and there is no reload button.
 */
export function refreshOnReturn() {
    let leftAt = Date.now();

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            leftAt = Date.now();
        } else if (Date.now() - leftAt > OUTDATED_AFTER) {
            router.reload();
        }
    });
}
