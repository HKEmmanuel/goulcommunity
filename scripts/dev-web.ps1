#requires -Version 5.1
<#
    Démarre le client web Next.js en développement (Turbopack).

    Prérequis : l'API Laravel doit tourner (scripts/dev-api.ps1) et .env.local
    doit contenir AUTH_SECRET et API_BASE_URL.

    Usage : pwsh -File scripts/dev-web.ps1 [-Port 3000]
#>
param([int]$Port = 3000)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path '.env.local')) {
    throw 'Fichier .env.local manquant : copiez .env.example et renseignez AUTH_SECRET.'
}

$env:NEXT_TELEMETRY_DISABLED = '1'
Write-Output "Client web : http://localhost:$Port"
& npm run dev -- --port $Port
