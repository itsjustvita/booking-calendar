import { createInertiaApp, type ResolvedComponent } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import ReactDOMServer from 'react-dom/server';
import { route, type Config, type RouteParams } from 'ziggy-js';

const appName = import.meta.env.VITE_APP_NAME || 'Hüttenapp';

createServer((page) =>
    createInertiaApp({
        page,
        render: ReactDOMServer.renderToString,
        title: (title) => (title ? `${title} - ${appName}` : appName),
        resolve: (name) => resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob<ResolvedComponent>('./pages/**/*.tsx')),
        setup: ({ App, props }) => {
            const ziggy = page.props.ziggy as unknown as Config & { location: string };

            // Make the global route() helper from the @routes directive available on the server.
            Object.assign(globalThis, {
                route: (name: string, params?: RouteParams<string>, absolute?: boolean) =>
                    route(name, params, absolute, { ...ziggy, location: new URL(ziggy.location) }),
            });

            return <App {...props} />;
        },
    }),
);
