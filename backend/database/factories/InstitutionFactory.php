<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\VerificationStatus;
use App\Models\Institution;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Institution>
 */
class InstitutionFactory extends Factory
{
    protected $model = Institution::class;

    public function definition(): array
    {
        $name = 'Universite '.Str::title($this->faker->unique()->word());

        return [
            'id' => Ids::make(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(6)),
            'description' => $this->faker->sentence(),
            'city' => 'Lome',
            'country' => 'TG',
            'verificationStatus' => VerificationStatus::UNVERIFIED,
            'isActive' => true,
            'subscriberCount' => 0,
        ];
    }

    public function verified(): static
    {
        return $this->state(fn () => ['verificationStatus' => VerificationStatus::VERIFIED]);
    }
}
