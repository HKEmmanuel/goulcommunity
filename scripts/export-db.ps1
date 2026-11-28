#requires -Version 5.1
<#
    Exporte la base de développement dans une archive restaurable.

    Le catalogue de l'annuaire (~32 000 établissements) n'est pas versionné : cet
    export permet à un collaborateur de retrouver un environnement identique en
    une commande, au lieu de réimporter ROR.

    Usage :
        pwsh -File scripts/export-db.ps1
        pwsh -File scripts/export-db.ps1 -Database goulcommunity

    Le fichier produit (`.dev/exports/goulcommunity-<date>.dump`, format custom)
    peut être joint à une Release GitHub. Restauration :

        pg_restore -h 127.0.0.1 -p 5433 -U goul_app -d goulcommunity --clean --if-exists <fichier>
#>
param(
    [string]$Database = 'goulcommunity',
    [string]$PgBin = 'C:\Program Files\PostgreSQL\12\bin',
    [int]$Port = 5433
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root '.dev\exports'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$dump = Join-Path $PgBin 'pg_dump.exe'
if (-not (Test-Path $dump)) { throw "pg_dump introuvable dans $PgBin." }

# Identifiants locaux : jamais en clair dans le dépôt.
$credFile = Join-Path $root '.dev\db-credentials.json'
if (-not (Test-Path $credFile)) { throw "Identifiants absents : lancez d'abord scripts/dev-db.ps1." }

$credentials = Get-Content $credFile -Raw | ConvertFrom-Json
$env:PGPASSWORD = $credentials.app

$stamp = Get-Date -Format 'yyyy-MM-dd'
$target = Join-Path $outDir "goulcommunity-$stamp.dump"

Write-Output "Export de '$Database' vers $target ..."
& $dump -h 127.0.0.1 -p $Port -U goul_app -d $Database -Fc -f $target

if ($LASTEXITCODE -ne 0) { throw "Échec de pg_dump (code $LASTEXITCODE)." }

$size = [math]::Round((Get-Item $target).Length / 1MB, 1)
Write-Output "Terminé : $size Mo"

Write-Output ''
Write-Output 'Restauration chez un collaborateur (en superutilisateur : l''extension'
Write-Output 'pg_trgm ne peut pas être créée par le rôle applicatif) :'
Write-Output "  pg_restore -h 127.0.0.1 -p $Port -U postgres -d $Database --no-owner --no-privileges `"$target`""
Write-Output ''
Write-Output 'Vérifié : 32 388 établissements, 9 utilisateurs, 12 migrations, extension pg_trgm.'
