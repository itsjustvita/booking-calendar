<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Database\Factories\BookingFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

enum BookingStatus: string
{
    case RESERVIERT = 'reserviert';
    case GEBUCHT = 'gebucht';
}

class Booking extends Model
{
    /** @use HasFactory<BookingFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'titel',
        'beschreibung',
        'start_datum',
        'end_datum',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'start_datum' => 'date',
            'end_datum' => 'date',
            'status' => BookingStatus::class,
        ];
    }

    /**
     * Get the user that owns the booking
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getUserCategoryAttribute()
    {
        return $this->user->category;
    }

    /**
     * Get the booking status in German
     */
    public function getStatusNameAttribute(): string
    {
        return match ($this->status) {
            BookingStatus::RESERVIERT => 'Reserviert',
            BookingStatus::GEBUCHT => 'Gebucht',
        };
    }

    /**
     * Check if booking is gebucht
     */
    public function isGebucht(): bool
    {
        return $this->status === BookingStatus::GEBUCHT;
    }

    /**
     * Check if booking is reserviert
     */
    public function isReserviert(): bool
    {
        return $this->status === BookingStatus::RESERVIERT;
    }

    /**
     * Get the number of nights between arrival and departure
     */
    public function getNightsAttribute(): int
    {
        return $this->nightsBetween($this->start_datum, $this->end_datum);
    }

    /**
     * Get the number of nights that fall into the given period
     */
    public function nightsBetween(CarbonInterface $from, CarbonInterface $until): int
    {
        return max(0, (int) round($this->start_datum->max($from)->diffInDays($this->end_datum->min($until))));
    }

    /**
     * Check if the stay occupies the morning of the given day (every day after the arrival up to the departure day)
     */
    public function occupiesMorningOf(CarbonInterface $day): bool
    {
        return $this->start_datum->lt($day) && $this->end_datum->gte($day);
    }

    /**
     * Check if the stay occupies the afternoon of the given day (from the arrival day up to the day before departure)
     */
    public function occupiesAfternoonOf(CarbonInterface $day): bool
    {
        return $this->start_datum->lte($day) && $this->end_datum->gt($day);
    }

    /**
     * Get the period as a German phrase, e.g. "5. bis 8. Februar 2027"
     */
    public function getPeriodAttribute(): string
    {
        $start = $this->start_datum->locale('de');
        $end = $this->end_datum->locale('de');

        $startFormat = match (true) {
            $start->isSameMonth($end) => 'D.',
            $start->isSameYear($end) => 'D. MMMM',
            default => 'D. MMMM YYYY',
        };

        return $start->isoFormat($startFormat).' bis '.$end->isoFormat('D. MMMM YYYY');
    }

    /**
     * Get formatted date range in German format
     */
    public function getDateRangeAttribute(): string
    {
        $start = $this->start_datum->locale('de')->format('d.m.Y');
        $end = $this->end_datum->locale('de')->format('d.m.Y');

        if ($start === $end) {
            return $start;
        }

        return "{$start} - {$end}";
    }

    /**
     * Get formatted start date in German format
     */
    public function getFormattedStartDateAttribute(): string
    {
        return $this->start_datum->locale('de')->format('d.m.Y');
    }

    /**
     * Get formatted end date in German format
     */
    public function getFormattedEndDateAttribute(): string
    {
        return $this->end_datum->locale('de')->format('d.m.Y');
    }

    /**
     * Get day name of start date in German
     */
    public function getStartDayNameAttribute(): string
    {
        return $this->start_datum->locale('de')->dayName;
    }

    /**
     * Get day name of end date in German
     */
    public function getEndDayNameAttribute(): string
    {
        return $this->end_datum->locale('de')->dayName;
    }

    /**
     * Get month name of start date in German
     */
    public function getStartMonthNameAttribute(): string
    {
        return $this->start_datum->locale('de')->monthName;
    }

    /**
     * Scope to get bookings that share at least one night with the given stay.
     * Arrival and departure on the same day do not collide (turnover day).
     */
    public function scopeOverlapping($query, CarbonInterface|string $arrival, CarbonInterface|string $departure)
    {
        return $query->whereDate('start_datum', '<', $departure)
            ->whereDate('end_datum', '>', $arrival);
    }

    /**
     * Scope to get bookings that touch the given days, including arrival and departure days
     */
    public function scopeTouching($query, CarbonInterface|string $firstDay, CarbonInterface|string $lastDay)
    {
        return $query->whereDate('start_datum', '<=', $lastDay)
            ->whereDate('end_datum', '>=', $firstDay);
    }

    /**
     * Scope to get gebucht bookings only
     */
    public function scopeGebucht($query)
    {
        return $query->where('status', BookingStatus::GEBUCHT);
    }

    /**
     * Scope to get reserviert bookings only
     */
    public function scopeReserviert($query)
    {
        return $query->where('status', BookingStatus::RESERVIERT);
    }

    /**
     * Scope to get bookings that arrive today or later
     */
    public function scopeUpcoming($query)
    {
        return $query->whereDate('start_datum', '>=', today());
    }
}
