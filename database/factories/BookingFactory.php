<?php

namespace Database\Factories;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Booking>
 */
class BookingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $arrival = Carbon::parse(fake()->dateTimeBetween('+1 day', '+6 months'))->startOfDay();

        return [
            'user_id' => User::factory(),
            'titel' => fake()->sentence(3),
            'beschreibung' => fake()->optional()->paragraph(),
            'start_datum' => $arrival,
            'end_datum' => $arrival->copy()->addDays(fake()->numberBetween(1, 7)),
            'status' => 'reserviert',
        ];
    }

    /**
     * Indicate the arrival and the departure day of the stay.
     */
    public function stay(string $arrival, string $departure): static
    {
        return $this->state(fn (array $attributes) => [
            'start_datum' => $arrival,
            'end_datum' => $departure,
        ]);
    }

    /**
     * Indicate that an admin has confirmed the booking.
     */
    public function gebucht(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'gebucht',
        ]);
    }
}
