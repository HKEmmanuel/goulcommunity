<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'firstName' => ['sometimes', 'string', 'min:2', 'max:50'],
            'lastName' => ['sometimes', 'string', 'min:2', 'max:50'],
            'username' => ['sometimes', 'string', 'min:3', 'max:30', 'regex:/^[a-zA-Z0-9_]+$/', 'unique:users,username,'.$userId],
            'bio' => ['sometimes', 'nullable', 'string', 'max:500'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'country' => ['sometimes', 'nullable', 'string', 'size:2'],
            'avatar' => ['sometimes', 'nullable', 'string', 'max:500'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'school' => ['sometimes', 'nullable', 'string', 'max:255'],
            'studyDomain' => ['sometimes', 'nullable', 'string', 'max:255'],
            'specialty' => ['sometimes', 'nullable', 'string', 'max:255'],
            'degreeLevel' => ['sometimes', 'nullable', 'string', 'max:255'],
            'academicYear' => ['sometimes', 'nullable', 'string', 'max:20'],
            'educations' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'skills' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'experiences' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'linkedinUrl' => ['sometimes', 'nullable', 'string', 'max:500'],
            'githubUrl' => ['sometimes', 'nullable', 'string', 'max:500'],
            'currentPassword' => ['sometimes', 'nullable', 'string'],
            'newPassword' => ['sometimes', 'nullable', 'string', 'min:8', 'regex:/[A-Z]/', 'regex:/[0-9]/'],
        ];
    }

    public function messages(): array
    {
        return [
            'username.unique' => 'Ce nom d\'utilisateur est déjà utilisé.',
            'newPassword.min' => 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
            'newPassword.regex' => 'Le nouveau mot de passe doit contenir une majuscule et un chiffre.',
        ];
    }
}
