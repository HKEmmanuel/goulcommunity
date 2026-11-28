<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\CategoryType;
use App\Http\Controllers\Controller;
use App\Http\Resources\ApiPresenter;
use App\Models\Category;
use App\Models\Club;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DirectoryController extends Controller
{
    /**
     * GET /api/v1/categories?type=INSTITUTION|CLUB
     */
    public function categories(Request $request): JsonResponse
    {
        $query = Category::query()->orderBy('name');

        if ($type = $request->query('type')) {
            $query->where('type', CategoryType::from(strtoupper($type))->value);
        }

        return response()->json([
            'categories' => $query->get()->map(fn (Category $category) => ApiPresenter::category($category))->all(),
        ]);
    }

    /**
     * GET /api/v1/search?q=
     * Unified search used by the public search page.
     */
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $limit = min((int) $request->integer('limit', 20), 50);
        $needle = \App\Support\SearchText::normalize($q);

        if ($q === '') {
            return response()->json([
                'query' => '',
                'institutions' => [],
                'clubs' => [],
                'total' => 0,
            ]);
        }

        $institutions = Institution::query()
            ->with('category')
            ->where('isActive', true)
            ->where(function ($sub) use ($q, $needle) {
                $sub->where('searchText', 'like', "%{$needle}%")
                    ->orWhere('name', 'ilike', "%{$q}%")
                    ->orWhere('city', 'ilike', "%{$q}%");
            })
            ->orderBy('name')
            ->limit($limit)
            ->get();

        $clubs = Club::query()
            ->with(['category', 'institution:id,name,slug,logo'])
            ->where('isActive', true)
            ->where(fn ($sub) => $sub
                ->where('name', 'ilike', "%{$q}%")
                ->orWhere('description', 'ilike', "%{$q}%")
                ->orWhere('city', 'ilike', "%{$q}%"))
            ->orderBy('name')
            ->limit($limit)
            ->get();

        return response()->json([
            'query' => $q,
            'institutions' => $institutions->map(fn (Institution $i) => ApiPresenter::institution($i))->all(),
            'clubs' => $clubs->map(fn (Club $c) => ApiPresenter::club($c))->all(),
            'total' => $institutions->count() + $clubs->count(),
        ]);
    }
}
