# Generates the string-backed PHP enums mirroring the legacy Prisma enums.
# Run once from the repository root: pwsh -File scripts/gen-enums.ps1
$ErrorActionPreference = 'Stop'
$outDir = Join-Path $PSScriptRoot '..\backend\app\Enums'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$enums = [ordered]@{
  'UserRole'           = @('USER','STUDENT','CLUB_LEADER','INSTITUTION_ADMIN','MODERATOR','SUPER_ADMIN')
  'VerificationStatus' = @('UNVERIFIED','CLAIMED','VERIFIED','SUSPENDED','REJECTED')
  'PageType'           = @('INSTITUTION','CLUB')
  'PostType'           = @('NEWS','ANNOUNCEMENT','EVENT','PRACTICAL','OFFICIAL')
  'PostStatus'         = @('DRAFT','PUBLISHED','WITHDRAWN')
  'RoleKey'            = @('SUPER_ADMIN','INSTITUTION_OWNER','INSTITUTION_MANAGER','INSTITUTION_STUDENT_AFFAIRS','INSTITUTION_COMMUNICATION','CLUB_PRESIDENT','CLUB_VICE_PRESIDENT','CLUB_SECRETARY','CLUB_TREASURER','CLUB_COMMUNICATION','CLUB_MODERATOR','CLUB_MEMBER','CLUB_MANAGER')
  'PermissionKey'      = @('PUBLISH_POST','SEND_ANNOUNCEMENT','MANAGE_INFO','MANAGE_MEMBERS','MANAGE_ACCESS','VIEW_STATS','MODERATE','MANAGE_FINANCES','VALIDATE_AFFILIATION')
  'NotificationType'   = @('NEW_POST','ANNOUNCEMENT','EVENT','SYSTEM')
  'ReportStatus'       = @('PENDING','REVIEWED','RESOLVED','DISMISSED')
  'CategoryType'       = @('INSTITUTION','CLUB')
  'AffiliationStatus'  = @('PENDING','ACCEPTED','REJECTED','CANCELLED')
}

foreach ($name in $enums.Keys) {
  $cases = ($enums[$name] | ForEach-Object { "    case $_ = '$_';" }) -join "`n"
  $body = @"
<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Values mirror the legacy Prisma enum "$name" so imported data stays valid.
 */
enum ${name}: string
{
$cases

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
"@
  # UTF-8 without BOM: a BOM would be emitted before <?php and break JSON responses.
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText((Join-Path $outDir "$name.php"), $body, $utf8NoBom)
  Write-Output "wrote app/Enums/$name.php"
}
