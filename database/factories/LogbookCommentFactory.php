<?php

namespace Database\Factories;

use App\Models\LogbookComment;
use App\Models\LogbookEntry;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LogbookComment>
 */
class LogbookCommentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'logbook_entry_id' => LogbookEntry::factory(),
            'user_id' => User::factory(),
            'kommentar' => fake()->sentence(),
        ];
    }
}
