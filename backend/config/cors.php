<?php

return [

    'paths' => ['api/*', 'storage/*', 'up'],

    'allowed_methods' => ['*'],

    /*
    | The API is called by the Next.js server (server-to-server) and, later, by
    | the Flutter mobile app. Only explicitly configured origins are allowed.
    */
    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', env('FRONTEND_URL', 'http://localhost:3000')))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 3600,

    // Bearer tokens: no cookies, so credentials must stay disabled.
    'supports_credentials' => false,
];
