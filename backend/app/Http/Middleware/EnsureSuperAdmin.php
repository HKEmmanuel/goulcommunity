<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Platform administration gate. Checked server-side on every admin route, never
 * only hidden in the interface.
 */
class EnsureSuperAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Non authentifié.'], 401);
        }

        if (! $user->isSuperAdmin()) {
            return response()->json(['message' => 'Accès réservé aux administrateurs généraux.'], 403);
        }

        return $next($request);
    }
}
