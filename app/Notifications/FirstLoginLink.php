<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Sends users from the old app the personal link with which they choose their password.
 */
class FirstLoginLink extends Notification
{
    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(User $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Ihr Zugang zum Hüttenkalender')
            ->greeting("Hallo {$notifiable->name},")
            ->line('der Hüttenkalender hat eine neue App. Ihr Konto und Ihre Buchungen sind schon übernommen, es fehlt nur noch Ihr Passwort.')
            ->action('Passwort festlegen', $notifiable->createFirstLoginLink())
            ->line('Künftig melden Sie sich mit dieser E-Mail-Adresse und dem neuen Passwort an.')
            ->line('Der Link ist nur für Sie bestimmt. Er gilt 30 Tage und nur einmal.');
    }
}
