<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| GOULCOMMUNITY web routes
|--------------------------------------------------------------------------
| The application is API-first: every screen is served by Next.js, which calls
| /api/v1/*. Only operational endpoints live here.
*/

Route::get('/', fn () => response()->json([
    'name' => config('app.name'),
    'api' => url('/api/v1'),
    'status' => 'ok',
]));
