#requires -Version 5.1
<#
    Démarre l'API Laravel en développement.

    PHP n'est pas dans le PATH par défaut sur cette machine : ajustez -Php si
    besoin. `PHPRC` pointe vers .dev/ afin que les extensions requises
    (pdo_pgsql, mbstring, openssl…) soient chargées, y compris dans les
    sous-processus (PHPUnit).

    Usage : pwsh -File scripts/dev-api.ps1 [-Port 8010]
#>
param(
    [int]$Port = 8010,
    [string]$Php = 'D:\php\php.exe',
    [string]$PhpIni = 'D:\startup\.dev\php.ini'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root 'backend'

if (-not (Test-Path $Php)) { throw "PHP introuvable : $Php" }
if (-not (Test-Path $PhpIni)) { throw "php.ini introuvable : $PhpIni" }

$env:PHPRC = Split-Path -Parent $PhpIni

if (-not (Test-Path (Join-Path $backend '.env'))) {
    Write-Output 'backend/.env absent : copie de .env.example (pensez à APP_KEY et DB_PASSWORD).'
    Copy-Item (Join-Path $backend '.env.example') (Join-Path $backend '.env')
}

Write-Output "API Laravel : http://127.0.0.1:$Port/api/v1"
Push-Location $backend
try {
    & $Php -c $PhpIni -S "127.0.0.1:$Port" -t (Join-Path $backend 'public') (Join-Path $backend 'public\router.php')
} finally {
    Pop-Location
}
