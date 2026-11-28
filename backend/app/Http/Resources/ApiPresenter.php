<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Category;
use App\Models\Club;
use App\Models\ClubAffiliationRequest;
use App\Models\Institution;
use App\Models\Notification;
use App\Models\Post;
use App\Models\Subscription;
use App\Models\User;
use App\Models\UserPageRole;
use App\Support\MediaPayload;

/**
 * Single place that defines the JSON shape consumed by the Next.js client and,
 * later, by the Flutter application.
 *
 * Field names stay camelCase because they mirror the legacy Prisma model, which
 * keeps the API a drop-in replacement for the previous Next.js route handlers.
 */
final class ApiPresenter
{
    public static function user(User $user): array
    {
        return [
            'id' => $user->id,
            'email' => $user->email,
            'username' => $user->username,
            'firstName' => $user->firstName,
            'lastName' => $user->lastName,
            'fullName' => $user->fullName(),
            'avatar' => $user->avatar,
            'bio' => $user->bio,
            'country' => $user->country,
            'city' => $user->city,
            'phone' => $user->phone,
            'systemRole' => $user->systemRole?->value,
            'isActive' => (bool) $user->isActive,
            'emailVerified' => $user->emailVerified?->toJSON(),
            'school' => $user->school,
            'studyDomain' => $user->studyDomain,
            'specialty' => $user->specialty,
            'degreeLevel' => $user->degreeLevel,
            'academicYear' => $user->academicYear,
            'educations' => $user->educations,
            'skills' => $user->skills,
            'experiences' => $user->experiences,
            'linkedinUrl' => $user->linkedinUrl,
            'githubUrl' => $user->githubUrl,
            'createdAt' => $user->createdAt?->toJSON(),
        ];
    }

    /** Reduced user shape used inside relations (never leaks the e-mail). */
    public static function publicUser(User $user): array
    {
        return [
            'id' => $user->id,
            'firstName' => $user->firstName,
            'lastName' => $user->lastName,
            'fullName' => $user->fullName(),
            'avatar' => $user->avatar,
            'username' => $user->username,
        ];
    }

    public static function category(Category $category): array
    {
        return [
            'id' => $category->id,
            'name' => $category->name,
            'slug' => $category->slug,
            'type' => $category->type,
            'description' => $category->description,
            'color' => $category->color,
        ];
    }

    public static function institution(Institution $institution): array
    {
        $data = [
            'id' => $institution->id,
            'name' => $institution->name,
            'acronym' => $institution->acronym,
            'slug' => $institution->slug,
            'logo' => $institution->logo,
            'coverImage' => $institution->coverImage,
            'description' => $institution->description,
            'longDescription' => $institution->longDescription,
            'type' => $institution->type,
            'motto' => $institution->motto,
            'foundedYear' => $institution->foundedYear,
            'accreditations' => $institution->accreditations,
            'campusList' => $institution->campusList,
            'faculties' => $institution->faculties,
            'address' => $institution->address,
            'city' => $institution->city,
            'country' => $institution->country,
            'countryName' => $institution->countryName,
            'latitude' => $institution->latitude,
            'longitude' => $institution->longitude,
            'phone' => $institution->phone,
            'email' => $institution->email,
            'website' => $institution->website,
            'socialLinks' => $institution->socialLinks,
            'programs' => $institution->programs,
            'domains' => $institution->domains,
            'verificationStatus' => $institution->verificationStatus?->value,
            'isActive' => (bool) $institution->isActive,
            'categoryId' => $institution->categoryId,
            'subscriberCount' => (int) $institution->subscriberCount,
            'createdAt' => $institution->createdAt?->toJSON(),
            'updatedAt' => $institution->updatedAt?->toJSON(),
        ];

        if ($institution->relationLoaded('category')) {
            $data['category'] = $institution->category ? self::category($institution->category) : null;
        }

        if ($institution->relationLoaded('clubs')) {
            $data['clubs'] = $institution->clubs->map(fn (Club $club) => self::club($club))->all();
        }

        if ($institution->relationLoaded('activeClubs')) {
            $data['clubs'] = $institution->activeClubs->map(fn (Club $club) => self::club($club))->all();
        }

        return $data;
    }

    public static function club(Club $club): array
    {
        $data = [
            'id' => $club->id,
            'name' => $club->name,
            'slug' => $club->slug,
            'logo' => $club->logo,
            'coverImage' => $club->coverImage,
            'description' => $club->description,
            'longDescription' => $club->longDescription,
            'motto' => $club->motto,
            'foundedYear' => $club->foundedYear,
            'meetingPlace' => $club->meetingPlace,
            'meetingSchedule' => $club->meetingSchedule,
            'membershipFee' => $club->membershipFee,
            'targetAudience' => $club->targetAudience,
            'registrationNumber' => $club->registrationNumber,
            'categoryId' => $club->categoryId,
            'institutionId' => $club->institutionId,
            'parentClubId' => $club->parentClubId,
            'isOfficial' => (bool) $club->isOfficial,
            'verificationStatus' => $club->verificationStatus?->value,
            'isActive' => (bool) $club->isActive,
            'country' => $club->country,
            'city' => $club->city,
            'phone' => $club->phone,
            'email' => $club->email,
            'website' => $club->website,
            'socialLinks' => $club->socialLinks,
            'subscriberCount' => (int) $club->subscriberCount,
            'createdAt' => $club->createdAt?->toJSON(),
            'updatedAt' => $club->updatedAt?->toJSON(),
        ];

        if ($club->relationLoaded('category')) {
            $data['category'] = $club->category ? self::category($club->category) : null;
        }

        if ($club->relationLoaded('institution')) {
            $data['institution'] = $club->institution ? [
                'id' => $club->institution->id,
                'name' => $club->institution->name,
                'slug' => $club->institution->slug,
                'logo' => $club->institution->logo,
                // Location: a club attached to an establishment inherits its
                // country and city, which is what the directory filters use.
                'country' => $club->institution->country,
                'city' => $club->institution->city,
            ] : null;
        }

        if ($club->relationLoaded('parentClub')) {
            $data['parentClub'] = $club->parentClub ? [
                'id' => $club->parentClub->id,
                'name' => $club->parentClub->name,
                'slug' => $club->parentClub->slug,
                'logo' => $club->parentClub->logo,
                'coverImage' => $club->parentClub->coverImage,
            ] : null;
        }

        if ($club->relationLoaded('subClubs')) {
            $data['subClubs'] = $club->subClubs->map(fn (Club $sub) => [
                'id' => $sub->id,
                'name' => $sub->name,
                'slug' => $sub->slug,
                'logo' => $sub->logo,
                'description' => $sub->description,
            ])->all();
        }

        if ($club->relationLoaded('outgoingAffiliations')) {
            $data['outgoingAffiliations'] = $club->outgoingAffiliations->map(self::affiliation(...))->all();
        }

        if ($club->relationLoaded('incomingAffiliations')) {
            $data['incomingAffiliations'] = $club->incomingAffiliations->map(self::affiliation(...))->all();
        }

        return $data;
    }

    public static function affiliation(ClubAffiliationRequest $request): array
    {
        $data = [
            'id' => $request->id,
            'sourceClubId' => $request->sourceClubId,
            'targetType' => $request->targetType?->value,
            'targetClubId' => $request->targetClubId,
            'targetInstitutionId' => $request->targetInstitutionId,
            'requestedById' => $request->requestedById,
            'status' => $request->status?->value,
            'message' => $request->message,
            'responseNote' => $request->responseNote,
            'createdAt' => $request->createdAt?->toJSON(),
            'updatedAt' => $request->updatedAt?->toJSON(),
        ];

        if ($request->relationLoaded('sourceClub') && $request->sourceClub) {
            $data['sourceClub'] = [
                'id' => $request->sourceClub->id,
                'name' => $request->sourceClub->name,
                'slug' => $request->sourceClub->slug,
                'logo' => $request->sourceClub->logo,
                'description' => $request->sourceClub->description,
            ];
        }

        if ($request->relationLoaded('targetClub') && $request->targetClub) {
            $data['targetClub'] = [
                'id' => $request->targetClub->id,
                'name' => $request->targetClub->name,
                'slug' => $request->targetClub->slug,
                'logo' => $request->targetClub->logo,
            ];
        }

        if ($request->relationLoaded('requestedBy') && $request->requestedBy) {
            $data['requestedBy'] = [
                'firstName' => $request->requestedBy->firstName,
                'lastName' => $request->requestedBy->lastName,
            ];
        }

        return $data;
    }

    public static function post(Post $post, ?bool $isRead = null): array
    {
        $media = MediaPayload::normalise($post->image, $post->media);

        $data = [
            'id' => $post->id,
            'title' => $post->title,
            'content' => $post->content,
            'image' => $media[0]['url'] ?? null,
            'media' => $media,
            'authorId' => $post->authorId,
            'pageType' => $post->pageType?->value,
            'institutionId' => $post->institutionId,
            'clubId' => $post->clubId,
            'type' => $post->type?->value,
            'status' => $post->status?->value,
            'notifySubscribers' => (bool) $post->notifySubscribers,
            'publishedAt' => $post->publishedAt?->toJSON(),
            'createdAt' => $post->createdAt?->toJSON(),
            'updatedAt' => $post->updatedAt?->toJSON(),
        ];

        if ($post->relationLoaded('author') && $post->author) {
            $data['author'] = self::publicUser($post->author);
        }

        if ($post->relationLoaded('institution') && $post->institution) {
            $data['institution'] = [
                'id' => $post->institution->id,
                'name' => $post->institution->name,
                'slug' => $post->institution->slug,
                'logo' => $post->institution->logo,
            ];
        } else {
            $data['institution'] = null;
        }

        if ($post->relationLoaded('club') && $post->club) {
            $data['club'] = [
                'id' => $post->club->id,
                'name' => $post->club->name,
                'slug' => $post->club->slug,
                'logo' => $post->club->logo,
            ];
        } else {
            $data['club'] = null;
        }

        $data['sourceName'] = $post->institution?->name ?? $post->club?->name ?? 'Page officielle';
        $data['sourceLogo'] = $post->institution?->logo ?? $post->club?->logo;
        $data['sourceSlug'] = $post->institution?->slug ?? $post->club?->slug;

        if ($isRead !== null) {
            $data['isRead'] = $isRead;
        }

        return $data;
    }

    public static function subscription(Subscription $subscription): array
    {
        $data = [
            'id' => $subscription->id,
            'userId' => $subscription->userId,
            'pageType' => $subscription->pageType?->value,
            'institutionId' => $subscription->institutionId,
            'clubId' => $subscription->clubId,
            'createdAt' => $subscription->createdAt?->toJSON(),
        ];

        if ($subscription->relationLoaded('institution')) {
            $data['institution'] = $subscription->institution ? [
                'id' => $subscription->institution->id,
                'name' => $subscription->institution->name,
                'slug' => $subscription->institution->slug,
                'logo' => $subscription->institution->logo,
                'city' => $subscription->institution->city,
                'verificationStatus' => $subscription->institution->verificationStatus?->value,
            ] : null;
        }

        if ($subscription->relationLoaded('club')) {
            $data['club'] = $subscription->club ? [
                'id' => $subscription->club->id,
                'name' => $subscription->club->name,
                'slug' => $subscription->club->slug,
                'logo' => $subscription->club->logo,
                'institution' => $subscription->club->relationLoaded('institution') && $subscription->club->institution
                    ? ['name' => $subscription->club->institution->name]
                    : null,
            ] : null;
        }

        return $data;
    }

    public static function notification(Notification $notification, bool $isRead): array
    {
        return [
            'id' => $notification->id,
            'type' => $notification->type?->value,
            'createdAt' => $notification->createdAt?->toJSON(),
            'postId' => $notification->postId,
            'isRead' => $isRead,
            'post' => $notification->relationLoaded('post') && $notification->post
                ? self::post($notification->post)
                : null,
        ];
    }

    public static function roleAssignment(UserPageRole $assignment): array
    {
        $data = [
            'id' => $assignment->id,
            'userId' => $assignment->userId,
            'roleId' => $assignment->roleId,
            'pageType' => $assignment->pageType?->value,
            'institutionId' => $assignment->institutionId,
            'clubId' => $assignment->clubId,
            'invitedById' => $assignment->invitedById,
            'acceptedAt' => $assignment->acceptedAt?->toJSON(),
            'isActive' => (bool) $assignment->isActive,
            'createdAt' => $assignment->createdAt?->toJSON(),
        ];

        if ($assignment->relationLoaded('role') && $assignment->role) {
            $data['role'] = [
                'id' => $assignment->role->id,
                'key' => $assignment->role->key?->value,
                'name' => $assignment->role->name,
                'scope' => $assignment->role->scope,
                'permissions' => $assignment->role->relationLoaded('permissions')
                    ? $assignment->role->permissions->map(fn ($p) => $p->key?->value)->all()
                    : [],
            ];
        }

        if ($assignment->relationLoaded('user') && $assignment->user) {
            $data['user'] = self::publicUser($assignment->user);
            $data['user']['email'] = $assignment->user->email;
        }

        if ($assignment->relationLoaded('extraPerms')) {
            $data['extraPermissions'] = $assignment->extraPerms
                ->map(fn ($extra) => $extra->permission->key?->value)
                ->all();
        }

        return $data;
    }
}
