<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\UserRole;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Contracts\Auth\CanResetPassword;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property string $id
 * @property string $email
 * @property string $username
 * @property string $passwordHash
 * @property string $firstName
 * @property string $lastName
 * @property UserRole $systemRole
 * @property bool $isActive
 */
class User extends Authenticatable implements CanResetPassword
{
    use HasApiTokens;
    use HasFactory;
    use Notifiable;

    protected $table = 'users';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'id',
        'email',
        'username',
        'passwordHash',
        'firstName',
        'lastName',
        'avatar',
        'bio',
        'country',
        'city',
        'phone',
        'systemRole',
        'isActive',
        'emailVerified',
        'school',
        'studyDomain',
        'specialty',
        'degreeLevel',
        'academicYear',
        'educations',
        'skills',
        'experiences',
        'linkedinUrl',
        'githubUrl',
    ];


    /**
     * Lien de réinitialisation vers l'interface, pas vers l'API.
     */
    public function sendPasswordResetNotification($token): void
    {
        $base = rtrim((string) config('app.frontend_url'), '/');
        $url = $base.'/auth/reinitialiser?token='.$token.'&email='.urlencode((string) $this->email);

        $this->notify(new \App\Notifications\ResetPasswordNotification($url));
    }

    protected $hidden = [
        'passwordHash',
    ];

    protected function casts(): array
    {
        return [
            'systemRole' => UserRole::class,
            'isActive' => 'boolean',
            'emailVerified' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    // ── Relations ───────────────────────────────────────────────────────────

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'userId');
    }

    public function userPageRoles(): HasMany
    {
        return $this->hasMany(UserPageRole::class, 'userId');
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class, 'authorId');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'userId');
    }

    public function readReceipts(): HasMany
    {
        return $this->hasMany(ReadReceipt::class, 'userId');
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class, 'reporterId');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class, 'actorId');
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    public function isSuperAdmin(): bool
    {
        return $this->systemRole === UserRole::SUPER_ADMIN;
    }

    public function isModerator(): bool
    {
        return in_array($this->systemRole, [UserRole::SUPER_ADMIN, UserRole::MODERATOR], true);
    }

    public function fullName(): string
    {
        return trim($this->firstName.' '.$this->lastName);
    }
}
