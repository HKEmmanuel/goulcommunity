#requires -Version 5.1
<#
    Prépare l'environnement de développement d'un nouveau collaborateur.

    - vérifie les outils (Git, Node, PHP, Composer) ;
    - crée les fichiers d'environnement à partir des modèles ;
    - génère APP_KEY et AUTH_SECRET ;
    - installe les dépendances, migre, renseigne les données de référence ;
    - propose la création du premier administrateur.

    Usage :
        pwsh -File scripts/dev-setup.ps1 -CheckOnly     # diagnostic seul
        pwsh -File scripts/dev-setup.ps1                # installation
#>
param(
    [switch]$CheckOnly,
    [string]$Php = 'D:\php\php.exe',
    [string]$AdminEmail = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$problems = 0

function Step($label) { Write-Output ""; Write-Output "== $label ==" }

function Check($label, [scriptblock]$probe) {
    try {
        $value = & $probe

        if ($value) { Write-Output ("  OK   {0} : {1}" -f $label, $value) } else { Write-Output ("  ATTENTION {0} introuvable" -f $label); $script:problems++ }
    } catch {
        Write-Output ("  ATTENTION {0} introuvable : {1}" -f $label, $_.Exception.Message)
        $script:problems++
    }
}

Step 'Outils'

Check 'git' { (git --version) -replace '^git version ', '' }
Check 'node' { (node -v) -replace '^v', '' }
Check 'npm' { (npm -v) }

if (Test-Path $Php) {
    Write-Output ("  OK   php : {0}" -f ((& $Php -r 'echo PHP_VERSION;')))
} else {
    $phpOnPath = Get-Command php -ErrorAction SilentlyContinue

    if ($phpOnPath) { Write-Output ("  OK   php : {0} ({1})" -f (& php -r 'echo PHP_VERSION;'), $phpOnPath.Source) }
    else { Write-Output "  ATTENTION php introuvable (attendu dans $Php ou dans le PATH)"; $problems++ }
}

$composer = Get-Command composer -ErrorAction SilentlyContinue
if ($composer) { Write-Output ("  OK   composer : {0}" -f (composer --version)) } else { Write-Output '  ATTENTION composer introuvable'; $problems++ }

Step 'Fichiers'

foreach ($pair in @(
    @{ Template = 'backend\.env.example'; Target = 'backend\.env' },
    @{ Template = '.env.example'; Target = '.env.local' }
)) {
    if (Test-Path $pair.Target) {
        Write-Output ("  OK   {0} existe" -f $pair.Target)
    } elseif ($CheckOnly) {
        Write-Output ("  A CREER {0} (copie de {1})" -f $pair.Target, $pair.Template)
    } else {
        Copy-Item $pair.Template $pair.Target
        Write-Output ("  OK   {0} créé depuis {1}" -f $pair.Target, $pair.Template)
    }
}

foreach ($dir in @('node_modules', 'backend\vendor')) {
    if (Test-Path $dir) { Write-Output ("  OK   {0} présent" -f $dir) }
    elseif ($CheckOnly) { Write-Output ("  A FAIRE installer {0}" -f $dir) }
}

if ($CheckOnly) {
    Write-Output ''
    if ($problems -gt 0) { Write-Warning "$problems point(s) à corriger avant l'installation."; exit 1 }

    Write-Output "Diagnostic terminé : l'environnement est prêt pour l'installation."
    Write-Output "Étapes suivantes : dev-db.ps1, migrate, db:seed, goul:create-admin (voir docs/ONBOARDING.md)."
    exit 0
}

Step 'Dépendances'

if (-not (Test-Path 'node_modules')) { npm install } else { Write-Output '  node_modules déjà présent' }

Push-Location backend
try {
    if (-not (Test-Path 'vendor')) {
        if ($composer) { composer install } else { Write-Warning 'composer absent : installez backend/vendor manuellement.' }
    } else {
        Write-Output '  backend/vendor déjà présent'
    }

    if (-not (Select-String -Path '.env' -Pattern '^APP_KEY=base64:' -Quiet)) {
        & $Php artisan key:generate
    }
} finally {
    Pop-Location
}

Step 'Base de données'

Push-Location backend
try {
    & $Php artisan migrate --force
    & $Php artisan db:seed --force
} finally {
    Pop-Location
}

if ($AdminEmail -ne '') {
    Step 'Administrateur'

    Push-Location backend
    try { & $Php artisan goul:create-admin $AdminEmail } finally { Pop-Location }
}

Step 'Terminé'

Write-Output 'Lancez maintenant : .\scripts\dev-db.ps1, .\scripts\dev-api.ps1, .\scripts\dev-web.ps1'
Write-Output 'Vérifiez : cd backend; php artisan test'
