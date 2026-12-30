<?php

namespace App\Http\Resources;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Booking
 */
class BookingResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titel' => $this->titel,
            'beschreibung' => $this->beschreibung,
            'start_datum' => $this->start_datum->toDateString(),
            'end_datum' => $this->end_datum->toDateString(),
            'nights' => $this->nights,
            'period' => $this->period,
            'status' => $this->status->value,
            'status_name' => $this->status_name,
            'created_at' => $this->created_at,
            'user' => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
                'category' => $this->user->category?->only(['id', 'name', 'color']),
            ],
            'can_edit' => $request->user()->can('update', $this->resource),
            'can_delete' => $request->user()->can('delete', $this->resource),
            'can_confirm' => $request->user()->can('confirm', $this->resource),
        ];
    }
}
