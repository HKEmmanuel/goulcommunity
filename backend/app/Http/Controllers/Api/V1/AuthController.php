<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Http\Resources\ApiPresenter;
use App\Models\User;
use App\Support\AuditLogger;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Token authentication.
 *
 * The Next.js server calls /auth/login with the credentials, stores the returned
 * Sanctum token in its encrypted session cookie, and forwards it as a bearer
 * token on every subsequent API call. The Flutter client will use the very same
 * endpoints.
 */
class AuthController extends Controller
{
    /**
     * GET /api/v1/auth/username-suggestion
     *
     * Propose un nom d'utilisateur à partir du prénom et du nom, en vérifiant sa
     * disponibilité, et renvoie une variante libre si la base est déjà prise.
     * Lecture seule, sans création de compte.
     */
    public function usernameSuggestion(Request $request): JsonResponse
    {
        $first = trim((string) $request->query('firstName', ''));
        $last = trim((string) $request->query('lastName', ''));
        $wanted = $this->slugUsername((string) $request->query('username', ''));

        $base = $wanted !== '' ? $wanted : $this->slugUsername($first.' '.$last);
        $base = mb_substr($base !== '' ? $base : 'membre', 0, 24);

        $available = ! User::query()->where('username', $base)->exists();
        $suggestion = $base;
        $suffix = 1;

        while (User::query()->where('username', $suggestion)->exists()) {
            $suffix++;
            $suggestion = mb_substr($base, 0, 24).$suffix;
        }

        return response()->json([
            'base' => $base,
            'available' => $available,
            'suggestion' => $suggestion,
        ]);
    }

    /** Nom d'utilisateur normalisé : minuscules, sans accents, séparateur « _ ». */
    private function slugUsername(string $value): string
    {
        $value = \App\Support\SearchText::normalize($value);
        $value = preg_replace('/[^a-z0-9]+/', '_', $value) ?? '';

        return trim($value, '_');
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::query()->create([
            'id' => Ids::make(),
            'email' => $data['email'],
            'username' => $data['username'],
            'passwordHash' => Hash::make($data['password']),
            'firstName' => $data['firstName'],
            'lastName' => $data['lastName'],
            'country' => 'TG',
            'systemRole' => UserRole::STUDENT,
            'school' => $data['school'] ?? null,
            'studyDomain' => $data['studyDomain'] ?? null,
            'specialty' => $data['specialty'] ?? null,
            'degreeLevel' => $data['degreeLevel'] ?? null,
            'skills' => $data['skills'] ?? null,
        ]);

        AuditLogger::log($user, 'USER_REGISTERED', 'USER', $user->id, [], $request);

        $token = $user->createToken('web')->plainTextToken;

        return response()->json([
            'message' => 'Compte créé avec succès',
            'userId' => $user->id,
            'token' => $token,
            'user' => ApiPresenter::user($user),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::query()->where('email', $data['email'])->first();

        // Same generic message whether the account exists or not.
        if (! $user || ! Hash::check($data['password'], $user->passwordHash)) {
            throw ValidationException::withMessages([
                'email' => ['Identifiants invalides.'],
            ]);
        }

        if (! $user->isActive) {
            return response()->json([
                'message' => 'Ce compte est désactivé. Contactez un administrateur.',
            ], 403);
        }

        // Accounts imported from the legacy application use `$2a$` hashes;
        // upgrade them transparently to the current algorithm and cost.
        if (Hash::needsRehash($user->passwordHash)) {
            $user->passwordHash = Hash::make($data['password']);
            $user->save();
        }

        $token = $user->createToken($data['device'] ?? 'web')->plainTextToken;

        AuditLogger::log($user, 'USER_LOGGED_IN', 'USER', $user->id, [], $request);

        return response()->json([
            'token' => $token,
            'user' => ApiPresenter::user($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Déconnexion effectuée']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => ApiPresenter::user($request->user())]);
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $data = $request->validated();

        $attributes = [];

        foreach ([
            'firstName', 'lastName', 'username', 'bio', 'city', 'country', 'avatar', 'phone',
            'school', 'studyDomain', 'specialty', 'degreeLevel', 'academicYear',
            'educations', 'skills', 'experiences', 'linkedinUrl', 'githubUrl',
        ] as $field) {
            if (array_key_exists($field, $data)) {
                $attributes[$field] = $data[$field];
            }
        }

        // Keep the headline academic fields in sync with the structured list.
        if (isset($data['educations']) && is_string($data['educations']) && $data['educations'] !== '') {
            $parsed = json_decode($data['educations'], true);

            if (is_array($parsed) && $parsed !== []) {
                $first = $parsed[0];

                $attributes['school'] ??= $first['school'] ?? null;
                $attributes['studyDomain'] ??= $first['field'] ?? null;
                $attributes['degreeLevel'] ??= $first['degree'] ?? null;
                $attributes['specialty'] ??= $first['specialty'] ?? null;
                $attributes['academicYear'] ??= $first['year'] ?? null;
            }
        }

        if (! empty($data['newPassword'])) {
            if (empty($data['currentPassword'])) {
                throw ValidationException::withMessages([
                    'currentPassword' => ['Le mot de passe actuel est requis.'],
                ]);
            }

            if (! Hash::check($data['currentPassword'], $user->passwordHash)) {
                throw ValidationException::withMessages([
                    'currentPassword' => ['Le mot de passe actuel est incorrect.'],
                ]);
            }

            $attributes['passwordHash'] = Hash::make($data['newPassword']);

            // Invalidate other sessions after a password change.
            $user->tokens()->where('id', '!=', $user->currentAccessToken()?->id)->delete();
        }

        if ($attributes !== []) {
            $user->fill($attributes)->save();
        }

        return response()->json([
            'user' => ApiPresenter::user($user->refresh()),
            'message' => 'Profil mis à jour avec succès',
        ]);
    }
}
