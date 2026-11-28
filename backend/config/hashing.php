<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Hash Driver
    |--------------------------------------------------------------------------
    */

    'driver' => env('HASH_DRIVER', 'bcrypt'),

    /*
    |--------------------------------------------------------------------------
    | Bcrypt Options
    |--------------------------------------------------------------------------
    |
    | `verify` is disabled on purpose: accounts created by the legacy Next.js
    | application were hashed by bcryptjs, which emits `$2a$` prefixes. PHP's
    | password_verify() accepts those hashes, but Laravel's strict algorithm
    | check would reject them and lock every existing user out. Passwords are
    | transparently re-hashed with `$2y$` on the next successful login.
    */

    'bcrypt' => [
        'rounds' => env('BCRYPT_ROUNDS', 12),
        'verify' => env('HASH_VERIFY', false),
    ],

    'argon' => [
        'memory' => env('ARGON_MEMORY', 65536),
        'threads' => env('ARGON_THREADS', 1),
        'time' => env('ARGON_TIME', 4),
        'verify' => env('HASH_VERIFY', false),
    ],

    'rehash_on_login' => env('HASH_REHASH_ON_LOGIN', true),

];
