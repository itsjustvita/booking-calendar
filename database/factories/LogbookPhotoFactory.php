<?php

namespace Database\Factories;

use App\Models\LogbookEntry;
use App\Models\LogbookPhoto;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LogbookPhoto>
 */
class LogbookPhotoFactory extends Factory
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
            'width' => 1600,
            'height' => 1200,
        ];
    }
}
