<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Arrival and Departure Times
    |--------------------------------------------------------------------------
    |
    | On a turnover day one party leaves in the morning and the next one arrives
    | in the afternoon. These fixed times are shown wherever a stay is booked
    | or displayed, so that everybody knows when the cabin changes hands.
    |
    */

    'arrival_from' => env('CABIN_ARRIVAL_FROM', '15:00'),

    'departure_until' => env('CABIN_DEPARTURE_UNTIL', '10:00'),

    /*
    |--------------------------------------------------------------------------
    | Default Weather Location
    |--------------------------------------------------------------------------
    |
    | This location is used for the weather on the dashboard until an
    | administrator chooses another one on the settings page.
    |
    */

    'weather_location' => [
        'city' => 'Doren',
        'country' => 'Österreich',
        'coordinates' => [
            'lat' => 47.4500,
            'lon' => 9.8833,
        ],
    ],

];
