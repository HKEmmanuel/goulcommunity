<?php

/**
 * Router for PHP's built-in development server.
 *
 * Laravel's `artisan serve` spawns a child process with piped stdio, which some
 * restricted environments forbid. Running the built-in server directly with
 * this router gives the same behaviour:
 *
 *   php -c .dev/php.ini -S 127.0.0.1:8010 -t backend/public backend/public/router.php
 *
 * Development only — never used by the production web server.
 */
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$file = __DIR__.$path;

// Serve existing static assets (uploaded media, favicon…) as-is.
if ($path !== '/' && is_file($file)) {
    return false;
}

require __DIR__.'/index.php';
