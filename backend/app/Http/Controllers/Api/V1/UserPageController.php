<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\PageAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserPageController extends Controller
{
    public function __construct(private readonly PageAccess $access) {}

    /**
     * GET /api/v1/me/pages
     * Pages the authenticated user administers, with their permissions.
     */
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'pages' => $this->access->managedPages($request->user())->all(),
            'systemRole' => $request->user()->systemRole->value,
            'isSuperAdmin' => $request->user()->isSuperAdmin(),
        ]);
    }
}
