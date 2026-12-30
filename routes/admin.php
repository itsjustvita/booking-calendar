<?php

use App\Http\Controllers\Admin\AccessLinkController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\UserCategoryController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    // User Management
    Route::resource('users', UserController::class);
    Route::patch('users/{user}/password', [UserController::class, 'updatePassword'])->name('users.update-password');
    Route::patch('users/{user}/toggle-active', [UserController::class, 'toggleActive'])->name('users.toggle-active');

    // Zugangslinks für Benutzer, die noch kein Passwort haben
    Route::post('users/{user}/access-link', [AccessLinkController::class, 'store'])->name('users.access-link');
    Route::post('access-links/send', [AccessLinkController::class, 'send'])->name('access-links.send');

    // Category Management (die Liste steht auf der Seite "Admin Settings")
    Route::resource('categories', UserCategoryController::class)->only(['store', 'edit', 'update', 'destroy']);

    // Admin Settings
    Route::get('settings', [SettingsController::class, 'index'])->name('settings.index');
});
