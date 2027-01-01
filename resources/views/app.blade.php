<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- The text is white, so the page has to be dark until the photo has loaded. --}}
        <style>
            html {
                background-color: #1f2f2b;
            }
        </style>

        <title data-inertia>{{ config('app.name', 'Buchungskalender') }}</title>

        {{-- The number goes up with every new logo. Otherwise browsers would keep showing the old one for days. --}}
        <link rel="icon" href="/favicon.ico?v=3" sizes="32x32">
        <link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
        <link rel="manifest" href="/manifest.json">
        <meta name="theme-color" content="#1f2f2b">
        <meta name="apple-mobile-web-app-title" content="{{ config('app.name') }}">

        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600" rel="stylesheet" />

        @routes
        @env('testing')
            {{-- In Tests keine Vite-Assets laden, um das Manifest zu vermeiden --}}
        @else
            @viteReactRefresh
            @vite(['resources/js/app.tsx'])
        @endenv
        @inertiaHead

        @production
            <script>
                if ('serviceWorker' in navigator) {
                    navigator.serviceWorker.register('/sw.js');
                }
            </script>
        @endproduction
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
