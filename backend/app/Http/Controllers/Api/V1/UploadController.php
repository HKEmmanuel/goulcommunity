<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\MediaPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Media uploads (logos, covers, post attachments).
 *
 * Files are stored on the public disk under uploads/YYYY/MM and served through
 * /storage. Only a whitelist of MIME types is accepted, and the stored filename
 * is generated server-side (the client name is never trusted).
 */
class UploadController extends Controller
{
    /**
     * POST /api/v1/uploads/token
     *
     * Jeton court (15 min) pour téléverser **directement** vers l'API depuis le
     * navigateur. Indispensable derrière un proxy serverless (Vercel limite le
     * corps des requêtes à ~4,5 Mo) : une vidéo ne passe pas par le BFF.
     */
    public function token(Request $request): JsonResponse
    {
        $token = $request->user()->createToken('upload', ['upload'], now()->addMinutes(15));

        return response()->json([
            'token' => $token->plainTextToken,
            'expiresIn' => 900,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => [
                'required',
                'file',
                'max:20480', // 20 MB
                'mimes:jpg,jpeg,png,webp,gif,svg,pdf,mp4,webm',
            ],
        ], [
            'file.required' => 'Aucun fichier reçu.',
            'file.max' => 'Le fichier ne doit pas dépasser 20 Mo.',
            'file.mimes' => 'Format non autorisé (images, PDF et vidéos uniquement).',
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $directory = 'uploads/'.now()->format('Y/m');

        $filename = Str::uuid()->toString().'.'.$extension;
        // Disque choisi par l'environnement : disque local en développement,
        // Cloudflare R2 en production (les fichiers survivent aux déploiements).
        $disk = (string) config('filesystems.media_disk', 'public');
        $path = $file->storeAs($directory, $filename, $disk);

        $url = $disk === 'public'
            ? rtrim((string) config('app.media_url', url('/storage')), '/').'/'.$path
            : Storage::disk($disk)->url($path);

        return response()->json([
            'url' => $url,
            'path' => $path,
            'name' => $file->getClientOriginalName(),
            'size' => $file->getSize(),
            'type' => MediaPayload::guessType($url),
        ], 201);
    }
}
