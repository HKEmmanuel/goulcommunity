#requires -Version 5.1
<#
    Démarre la base PostgreSQL locale de développement de GOULCOMMUNITY.

    - crée le cluster dans .dev/pgdata s'il n'existe pas ;
    - démarre le serveur sur 127.0.0.1:5433 ;
    - crée les bases `goulcommunity` et `goulcommunity_test` si nécessaire.

    Le cluster est privé au projet : il n'expose rien hors de la machine et
    n'entre pas en conflit avec un PostgreSQL système (port 5432).

    Usage : pwsh -File scripts/dev-db.ps1
#>
param(
    [int]$Port = 5433,
    [string]$PgBin = 'C:\Program Files\PostgreSQL\12\bin'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$data = Join-Path $root '.dev\pgdata'
$log = Join-Path $root '.dev\pg.log'
$credFile = Join-Path $root '.dev\db-credentials.json'

# Aucun mot de passe en clair dans le dépôt. L'ordre de résolution est :
#   1. variables d'environnement (intégration continue) ;
#   2. .dev\db-credentials.json (créé au premier lancement, ignoré par Git) ;
#   3. génération aléatoire, puis écriture dans ce fichier.
function New-GoulPassword {
    $bytes = New-Object byte[] 18
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)

    return ([Convert]::ToBase64String($bytes) -replace '[^A-Za-z0-9]', '').Substring(0, 24)
}

$stored = if (Test-Path $credFile) { Get-Content $credFile -Raw | ConvertFrom-Json } else { $null }

$password = if ($env:GOUL_DB_SUPERUSER_PASSWORD) {
    $env:GOUL_DB_SUPERUSER_PASSWORD
} elseif ($stored -and $stored.superuser) {
    $stored.superuser
} else {
    New-GoulPassword
}

$appPassword = if ($env:GOUL_DB_PASSWORD) {
    $env:GOUL_DB_PASSWORD
} elseif ($stored -and $stored.app) {
    $stored.app
} else {
    New-GoulPassword
}

if (-not (Test-Path $credFile)) {
    New-Item -ItemType Directory -Force -Path (Split-Path $credFile) | Out-Null
    @{ superuser = $password; app = $appPassword } | ConvertTo-Json | Set-Content $credFile -Encoding utf8
    Write-Output "Identifiants générés dans .dev\db-credentials.json (ignoré par Git)."
}

if (-not (Test-Path (Join-Path $PgBin 'postgres.exe'))) {
    throw "Binaires PostgreSQL introuvables dans $PgBin. Ajustez -PgBin."
}

if (-not (Test-Path (Join-Path $data 'PG_VERSION'))) {
    Write-Output "Initialisation du cluster dans $data ..."
    $pwFile = Join-Path $root '.dev\pg-pw.txt'
    New-Item -ItemType Directory -Force -Path (Split-Path $pwFile) | Out-Null
    Set-Content -Path $pwFile -Value $password -NoNewline -Encoding ascii
    & (Join-Path $PgBin 'initdb.exe') -D $data -U postgres --pwfile=$pwFile -E UTF8 --locale=C --auth-local=trust --auth-host=scram-sha-256 | Out-Null
    Remove-Item $pwFile -Force
}

# Déjà démarré ?
& (Join-Path $PgBin 'pg_isready.exe') -h 127.0.0.1 -p $Port | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Output "PostgreSQL répond déjà sur 127.0.0.1:$Port."
} else {
    Write-Output "Démarrage de PostgreSQL sur 127.0.0.1:$Port ..."
    Start-Process -FilePath (Join-Path $PgBin 'postgres.exe') `
        -ArgumentList @('-D', $data, '-p', $Port, '-c', 'listen_addresses=127.0.0.1') `
        -RedirectStandardOutput $log -RedirectStandardError "$log.err" -WindowStyle Hidden
    Start-Sleep -Seconds 3
}

$env:PGPASSWORD = $password
$psql = Join-Path $PgBin 'psql.exe'

& $psql -h 127.0.0.1 -p $Port -U postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='goul_app'" | Out-Null
if ($LASTEXITCODE -ne 0 -or -not (& $psql -h 127.0.0.1 -p $Port -U postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='goul_app'")) {
    & $psql -h 127.0.0.1 -p $Port -U postgres -c "CREATE ROLE goul_app LOGIN PASSWORD '$appPassword';" | Out-Null
}

foreach ($db in 'goulcommunity', 'goulcommunity_test') {
    $exists = & $psql -h 127.0.0.1 -p $Port -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$db'"
    if (-not $exists) {
        & $psql -h 127.0.0.1 -p $Port -U postgres -c "CREATE DATABASE $db WITH ENCODING 'UTF8' TEMPLATE template0 OWNER goul_app;" | Out-Null
        Write-Output "Base $db créée."
    }
}

Write-Output "Base prête : postgresql://goul_app@127.0.0.1:$Port/goulcommunity"
