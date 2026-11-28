<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\User;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected $model = User::class;

    public function definition(): array
    {
        return [
            'id' => Ids::make(),
            'email' => Str::lower(Str::ulid()->toBase32()).'@example.test',
            'username' => 'u'.Str::lower(Str::random(10)),
            'passwordHash' => Hash::make('Password1'),
            'firstName' => 'Test',
            'lastName' => 'User',
            'country' => 'TG',
            'systemRole' => UserRole::USER,
            'isActive' => true,
        ];
    }

    public function student(): static
    {
        return $this->state(fn () => ['systemRole' => UserRole::STUDENT]);
    }

    public function superAdmin(): static
    {
        return $this->state(fn () => ['systemRole' => UserRole::SUPER_ADMIN]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['isActive' => false]);
    }
}
