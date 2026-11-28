<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'firstName' => ['required', 'string', 'min:2', 'max:50'],
            'lastName' => ['required', 'string', 'min:2', 'max:50'],
            'username' => ['required', 'string', 'min:3', 'max:30', 'regex:/^[a-zA-Z0-9_]+$/', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'regex:/[A-Z]/', 'regex:/[0-9]/'],
            'school' => ['nullable', 'string', 'max:255'],
            'studyDomain' => ['nullable', 'string', 'max:255'],
            'specialty' => ['nullable', 'string', 'max:255'],
            'degreeLevel' => ['nullable', 'string', 'max:255'],
            'skills' => ['nullable', 'string', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'firstName.min' => 'Le prénom doit contenir au moins 2 caractères.',
            'lastName.min' => 'Le nom doit contenir au moins 2 caractères.',
            'username.regex' => 'Le nom d\'utilisateur ne peut contenir que des lettres, des chiffres et « _ ».',
            'username.unique' => 'Ce nom d\'utilisateur est déjà utilisé.',
            'email.unique' => 'Cet email est déjà utilisé.',
            'password.min' => 'Le mot de passe doit contenir au moins 8 caractères.',
            'password.regex' => 'Le mot de passe doit contenir au moins une majuscule et un chiffre.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => is_string($this->email) ? mb_strtolower(trim($this->email)) : $this->email,
            'username' => is_string($this->username) ? mb_strtolower(trim($this->username)) : $this->username,
            'firstName' => is_string($this->firstName) ? trim($this->firstName) : $this->firstName,
            'lastName' => is_string($this->lastName) ? trim($this->lastName) : $this->lastName,
        ]);
    }
}
