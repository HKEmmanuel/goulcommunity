<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\DeviceToken;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Enregistrement des appareils pour les notifications push (FCM).
 */
class DeviceController extends Controller
{
    /** POST /devices — associer un jeton FCM à l'utilisateur courant. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string', 'max:300'],
            'platform' => ['nullable', Rule::in(['android', 'ios', 'web'])],
        ]);

        // Un même téléphone peut changer de compte : le jeton suit le dernier
        // utilisateur connecté, sans doublon.
        $device = DeviceToken::query()->updateOrCreate(
            ['token' => $data['token']],
            [
                'id' => DeviceToken::query()->where('token', $data['token'])->value('id') ?? Ids::make(),
                'userId' => $request->user()->id,
                'platform' => $data['platform'] ?? 'android',
            ],
        );

        return response()->json([
            'success' => true,
            'device' => ['id' => $device->id, 'platform' => $device->platform],
        ], 201);
    }

    /** DELETE /devices/{token} — retirer l'appareil (déconnexion). */
    public function destroy(Request $request, string $token): JsonResponse
    {
        DeviceToken::query()
            ->where('token', $token)
            ->where('userId', $request->user()->id)
            ->delete();

        return response()->json(['success' => true]);
    }
}
