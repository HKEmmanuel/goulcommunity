<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\VerificationStatus;
use App\Models\Club;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Club>
 */
class ClubFactory extends Factory
{
    protected $model = Club::class;

    public function definition(): array
    {
        $name = 'Club '.Str::title($this->faker->unique()->word());

        return [
            'id' => Ids::make(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(6)),
            'description' => $this->faker->sentence(),
            'country' => 'TG',
            'verificationStatus' => VerificationStatus::UNVERIFIED,
            'isActive' => true,
            'subscriberCount' => 0,
        ];
    }

    public function forInstitution(string $institutionId): static
    {
        return $this->state(fn () => ['institutionId' => $institutionId]);
    }
}
