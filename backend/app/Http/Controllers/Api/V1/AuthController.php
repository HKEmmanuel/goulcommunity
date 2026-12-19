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
use App\Models\Post;
use App\Support\AuditLogger;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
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


    /**
     * POST /api/v1/auth/forgot-password
     *
     * Envoie un lien de réinitialisation. La réponse est toujours identique,
     * qu'un compte existe ou non : on ne révèle jamais quelles adresses sont
     * inscrites.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $email = mb_strtolower(trim($data['email']));
        $user = User::query()->where('email', $email)->first();

        // Le transport « log » écrit dans les journaux au lieu d'envoyer : sans
        // ce garde-fou, l'API annoncerait un envoi qui n'a pas eu lieu.
        $mailEnabled = config('mail.default') !== 'log';
        $accepted = false;

        if ($user) {
            try {
                $accepted = Password::sendResetLink(['email' => $email]) === Password::RESET_LINK_SENT;
            } catch (\Throwable $exception) {
                report($exception);
            }
        }

        return response()->json([
            'message' => $mailEnabled
                ? 'Si un compte existe pour cette adresse, un lien de réinitialisation vient d\'être envoyé.'
                : 'Votre demande est enregistrée, mais l\'envoi d\'e-mails n\'est pas encore activé sur la plateforme.',
            'delivered' => $mailEnabled && $accepted,
            'mail_enabled' => $mailEnabled,
        ]);
    }

    /**
     * POST /api/v1/auth/reset-password
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'regex:/[A-Z]/', 'regex:/[0-9]/'],
        ]);

        $status = Password::reset(
            [
                'email' => $data['email'],
                'password' => $data['password'],
                'password_confirmation' => $data['password_confirmation'] ?? $data['password'],
                'token' => $data['token'],
            ],
            function (User $user, string $password): void {
                $user->passwordHash = Hash::make($password);
                $user->save();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'Ce lien est invalide ou a expiré. Demandez-en un nouveau.',
            ], 422);
        }

        return response()->json(['message' => 'Votre mot de passe a été réinitialisé.']);
    }


    /**
     * DELETE /api/v1/auth/me
     *
     * Suppression du compte par son titulaire. Exigée par Google Play pour toute
     * application qui permet de créer un compte.
     *
     * Le mot de passe est vérifié : un jeton volé ne suffit pas à effacer un
     * compte. Les données liées partent avec lui (abonnements, rôles de page,
     * demandes de revendication, publications, notifications, jetons).
     */
    public function destroyAccount(Request $request): JsonResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string'],
        ]);

        $user = $request->user();

        if (! Hash::check($data['password'], (string) $user->passwordHash)) {
            return response()->json([
                'message' => 'Mot de passe incorrect.',
                'errors' => ['password' => ['Mot de passe incorrect.']],
            ], 422);
        }

        // Ne jamais laisser la plateforme sans administrateur.
        if ($user->systemRole === UserRole::SUPER_ADMIN) {
            $remaining = User::query()
                ->where('systemRole', UserRole::SUPER_ADMIN)
                ->where('id', '!=', $user->id)
                ->count();

            if ($remaining === 0) {
                return response()->json([
                    'message' => 'Vous êtes le dernier administrateur : nommez un autre administrateur avant de supprimer ce compte.',
                ], 422);
            }
        }

        DB::transaction(function () use ($user): void {
            // Les publications bloquent la suppression (clé étrangère sans cascade).
            Post::query()->where('authorId', $user->id)->delete();

            // Jetons d'accès et d'appareil.
            $user->tokens()->delete();

            $user->delete();
        });

        return response()->json(['success' => true]);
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


    /**
     * POST /api/v1/auth/google
     *
     * Connexion « Se connecter avec Google » pour l'application mobile. Le client
     * envoie l'idToken obtenu par le SDK Google ; le serveur le vérifie auprès de
     * Google, retrouve ou crée le compte par e-mail, puis renvoie le même format
     * que /auth/login.
     */
    public function google(Request $request): JsonResponse
    {
        $data = $request->validate([
            'idToken' => ['required', 'string'],
            'device' => ['nullable', 'string', 'max:60'],
        ]);

        try {
            $response = \Illuminate\Support\Facades\Http::asForm()
                ->timeout(15)
                ->post('https://oauth2.googleapis.com/tokeninfo', ['id_token' => $data['idToken']]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Vérification Google impossible pour le moment.'], 503);
        }

        if (! $response->ok()) {
            return response()->json(['message' => 'Jeton Google invalide ou expiré.'], 422);
        }

        $claims = $response->json();
        $expectedClient = (string) config('services.google.client_id');

        if ($expectedClient !== '' && ($claims['aud'] ?? null) !== $expectedClient) {
            return response()->json(['message' => 'Ce jeton n\'est pas destiné à cette application.'], 422);
        }

        $verified = filter_var($claims['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if (! $verified || empty($claims['email'])) {
            return response()->json(['message' => 'Adresse Google non vérifiée.'], 422);
        }

        $email = mb_strtolower((string) $claims['email']);
        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            $firstName = trim((string) ($claims['given_name'] ?? 'Membre'));
            $lastName = trim((string) ($claims['family_name'] ?? 'Google'));
            $base = preg_replace('/[^a-z0-9]+/', '_', mb_strtolower($email)) ?? 'membre';
            $base = mb_substr($base, 0, 24);
            $username = $base;
            $suffix = 1;

            while (User::query()->where('username', $username)->exists()) {
                $suffix++;
                $username = mb_substr($base, 0, 24).$suffix;
            }

            $user = User::query()->create([
                'id' => \App\Support\Ids::make(),
                'email' => $email,
                'username' => $username,
                'passwordHash' => Hash::make(\Illuminate\Support\Str::random(48)),
                'firstName' => $firstName !== '' ? $firstName : 'Membre',
                'lastName' => $lastName !== '' ? $lastName : 'Google',
                'country' => 'TG',
                'systemRole' => UserRole::STUDENT,
                'avatar' => $claims['picture'] ?? null,
                'emailVerified' => true,
                'isActive' => true,
            ]);
        }

        if (! $user->isActive) {
            return response()->json([
                'message' => 'Ce compte est désactivé. Contactez un administrateur.',
            ], 403);
        }

        $token = $user->createToken($data['device'] ?? 'google')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => ApiPresenter::user($user),
       ]);
    }

    public function logout(Request $request): JsonResponse
    {
        // L'application mobile envoie le jeton FCM de l'appareil : on le retire
        // pour ne plus pousser de notifications vers un téléphone déconnecté.
        $deviceToken = $request->input('deviceToken');

        if (is_string($deviceToken) && $deviceToken !== '' && $request->user()) {
            \App\Models\DeviceToken::query()
                ->where('token', $deviceToken)
                ->where('userId', $request->user()->id)
                ->delete();
        }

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
