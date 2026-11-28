<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Category extends Model
{
    use HasFactory;

    protected $table = 'categories';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $primaryKey = 'id';

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = null;

    protected $fillable = ['id', 'name', 'slug', 'type', 'description', 'color'];

    protected function casts(): array
    {
        return [
            'createdAt' => 'datetime',
        ];
    }

    public function scopeOfType($query, PageType|string $type)
    {
        return $query->where('type', $type instanceof PageType ? $type->value : $type);
    }
}
