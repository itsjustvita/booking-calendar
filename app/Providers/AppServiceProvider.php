<?php

namespace App\Providers;

use Illuminate\Support\Facades\Mail;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Links aus der lokalen Umgebung führen ins Leere. Deshalb bekommt sie nur der Absender selbst.
        if ($this->app->isLocal()) {
            Mail::alwaysTo(config('mail.from.address'));
        }
    }
}
