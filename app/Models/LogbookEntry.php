<?php

namespace App\Models;

use Database\Factories\LogbookEntryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LogbookEntry extends Model
{
    /** @use HasFactory<LogbookEntryFactory> */
    use HasFactory;

    /**
     * The relationships that should always be loaded.
     *
     * @var array<int, string>
     */
    protected $with = [
        'user',
        'photos',
        'likes.user',
        'comments.user',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'text',
        'checksum',
    ];

    /**
     * The database removes the photos along with their entry, but only the model removes the files.
     */
    protected static function booted(): void
    {
        static::deleting(function (LogbookEntry $entry): void {
            $entry->photos->each->delete();
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the photos in the order in which they were chosen
     */
    public function photos(): HasMany
    {
        return $this->hasMany(LogbookPhoto::class)->oldest('id');
    }

    public function likes(): HasMany
    {
        return $this->hasMany(LogbookLike::class)->oldest('id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(LogbookComment::class)->oldest('id');
    }
}
