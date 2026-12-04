<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Lien de réinitialisation envoyé par e-mail.
 *
 * Le lien pointe vers l'interface (Next.js), pas vers l'API : l'utilisateur
 * choisit son nouveau mot de passe dans une page soignée, puis la page appelle
 * l'API.
 */
class ResetPasswordNotification extends Notification
{
    public function __construct(private readonly string $url) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Réinitialisez votre mot de passe — GOULCOMMUNITY')
            ->greeting('Bonjour '.($notifiable->firstName ?? '').',')
            ->line('Vous avez demandé à réinitialiser votre mot de passe sur GOULCOMMUNITY.')
            ->action('Choisir un nouveau mot de passe', $this->url)
            ->line('Ce lien expire dans 60 minutes et ne peut servir qu\'une fois.')
            ->line('Si vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail : votre mot de passe actuel reste valable.')
            ->salutation('— L\'équipe GOULCOMMUNITY');
    }
}
