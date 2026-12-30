<?php

use App\Models\User;
use App\Notifications\FirstLoginLink;
use App\Providers\AppServiceProvider;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mime\Email;

function sentMail(): Email
{
    return Mail::getSymfonyTransport()->messages()->sole()->getOriginalMessage();
}

it('schreibt E-Mails durchgehend auf Deutsch', function (Notification $notification, string $subject) {
    User::factory()->withoutPassword()->create()->notify($notification);

    $mail = sentMail();
    $textWithoutLinks = preg_replace('~https?://\S+~', '', $mail->getTextBody());
    expect($mail->getSubject())->toBe($subject)
        ->and($textWithoutLinks)->toContain('Viele Grüße')
        ->not->toMatch('/\b(Hello|Regards|password|trouble|reserved|You are)\b/i');
})->with([
    'Zugangslink' => [fn () => new FirstLoginLink, 'Ihr Zugang zum Hüttenkalender'],
    'Passwort vergessen' => [fn () => new ResetPassword('schluessel'), 'Neues Passwort festlegen'],
]);

it('schickt in der lokalen Umgebung alle E-Mails an den Absender statt an echte Benutzer', function () {
    config(['mail.from.address' => 'absender@example.com']);
    $this->app->detectEnvironment(fn (): string => 'local');
    (new AppServiceProvider($this->app))->boot();

    User::factory()->withoutPassword()->create(['email' => 'berta@example.com'])->notify(new FirstLoginLink);

    expect(collect(sentMail()->getTo())->map->getAddress()->all())->toBe(['absender@example.com']);
});
