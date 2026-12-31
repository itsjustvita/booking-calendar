import { router } from '@inertiajs/react';

const OUTDATED_AFTER = 5 * 60 * 1000;

/**
 * On a home screen, the app stays open for days, and there is no reload button.
 * So it loads the current state when somebody returns after a while, and itself when there is a new version.
 */
export function stayUpToDate() {
    let leftAt = Date.now();
    let endlessLists: string[] = [];

    router.on('navigate', (event) => {
        endlessLists = Object.keys(event.detail.page.scrollProps ?? {});
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            leftAt = Date.now();
        } else if (Date.now() - leftAt > OUTDATED_AFTER) {
            refresh(endlessLists);
        }
    });

    // The server answers a request of an old version only with the hint that there is a new one.
    // If the request was made in the background, Inertia leaves it at that, and an endless list would simply end.
    router.on('location', ({ detail: { url, versionChange } }) => {
        if (versionChange && url.pathname === window.location.pathname && !hasUnsavedInput()) {
            window.location.reload();
        }
    });
}

function refresh(endlessLists: string[]) {
    if (hasUnsavedInput()) {
        router.reload({ except: endlessLists });

        return;
    }

    router.reload({
        // Without the reset, the new entries would be mixed with the old ones.
        reset: endlessLists,
        // The same would happen with older entries that are still on their way.
        onSuccess: () => router.cancelAll({ sync: false }),
    });
}

/** An open dialog, or a field like the one for a comment that contains text instead of its placeholder. */
function hasUnsavedInput(): boolean {
    return document.querySelector('[role=dialog], [placeholder]:not(:placeholder-shown)') !== null;
}
