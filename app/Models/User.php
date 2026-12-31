<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Password;

enum UserRole: string
{
    case ADMIN = 'admin';
    case USER = 'user';
}

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The default values, matching the database.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => 'user',
        'is_active' => true,
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_active',
        'category_id',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_active' => 'boolean',
        ];
    }

    /**
     * The database removes the logbook entries along with their user, but only the model removes the files of the photos.
     */
    protected static function booted(): void
    {
        static::deleting(function (User $user): void {
            $user->logbookEntries->each->delete();
        });
    }

    /**
     * Get the user's bookings
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    /**
     * Get the user's created todos
     */
    public function createdTodos(): HasMany
    {
        return $this->hasMany(Todo::class, 'created_by');
    }

    /**
     * Get the user's completed todos
     */
    public function completedTodos(): HasMany
    {
        return $this->hasMany(Todo::class, 'completed_by');
    }

    /**
     * Get the user's todo comments
     */
    public function todoComments(): HasMany
    {
        return $this->hasMany(TodoComment::class);
    }

    /**
     * Get the user's entries in the logbook
     */
    public function logbookEntries(): HasMany
    {
        return $this->hasMany(LogbookEntry::class);
    }

    /**
     * Get the user's comments in the logbook
     */
    public function logbookComments(): HasMany
    {
        return $this->hasMany(LogbookComment::class);
    }

    /**
     * Get the categories the user has created
     */
    public function createdCategories(): HasMany
    {
        return $this->hasMany(UserCategory::class, 'created_by');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(UserCategory::class, 'category_id');
    }

    /**
     * Check if user is admin
     */
    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    /**
     * Check if user is active
     */
    public function isActive(): bool
    {
        return $this->is_active;
    }

    /**
     * Check if the user has a password. Users from the old app choose one at their first login.
     */
    public function getHasPasswordAttribute(): bool
    {
        return $this->password !== null;
    }

    /**
     * Create the personal link with which the user chooses the first password. It replaces the previous one.
     */
    public function createFirstLoginLink(): string
    {
        // Mit der E-Mail-Adresse im Link hielten Spamfilter die Mail eher für Phishing.
        return route('first-login', [
            'token' => Password::broker('first_login')->createToken($this),
            'user' => $this->id,
        ]);
    }

    /**
     * Check if no other active admin would remain without this user
     */
    public function isLastActiveAdmin(): bool
    {
        return $this->isAdmin()
            && $this->isActive()
            && static::query()->active()->where('role', UserRole::ADMIN)->whereKeyNot($this->id)->doesntExist();
    }

    /**
     * Get the user's role as string
     */
    public function getRoleNameAttribute(): string
    {
        return match ($this->role) {
            UserRole::ADMIN => 'Administrator',
            UserRole::USER => 'Benutzer',
        };
    }

    /**
     * Scope to get only active users
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope to get only inactive users
     */
    public function scopeInactive($query)
    {
        return $query->where('is_active', false);
    }
}
