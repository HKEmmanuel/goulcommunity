<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Authentication defaults
    |--------------------------------------------------------------------------
    | The web client authenticates against POST /api/v1/auth/login and keeps the
    | returned Sanctum token server-side. Every API request is authenticated
    | with that bearer token through the "sanctum" guard.
    */

    'defaults' => [
        'guard' => env('AUTH_GUARD', 'web'),
        'passwords' => 'users',
    ],

    'guards' => [
        'web' => [
            'driver' => 'session',
            'provider' => 'users',
        ],

        'sanctum' => [
            'driver' => 'sanctum',
            'provider' => 'users',
        ],
    ],

    'providers' => [
        'users' => [
            'driver' => 'eloquent',
            'model' => App\Models\User::class,
        ],
    ],

    'passwords' => [
        'users' => [
            'provider' => 'users',
            'table' => 'password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
    ],

    'password_timeout' => 10800,
];
