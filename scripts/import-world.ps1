# Importe les établissements du monde en production, pays par pays.
#
# Le fichier CSV par pays est envoyé à l'endpoint d'import de l'administration.
# Les résultats sont journalisés dans .dev/exports/import-log.csv pour permettre
# de reprendre en cas d'interruption.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$csvDir = Join-Path $root '.dev\exports\csv'
$logPath = Join-Path $root '.dev\exports\import-log.csv'
$api = 'https://goulcommunity.onrender.com/api/v1'

if (-not (Test-Path $csvDir)) { throw "Dossier CSV introuvable : $csvDir" }

$login = Invoke-RestMethod -Uri "$api/auth/login" -Method Post `
    -ContentType 'application/json; charset=utf-8' `
    -Body (@{ email = 'admin@goulcommunity.tg'; password = 'Admin2024!' } | ConvertTo-Json) `
    -TimeoutSec 120

if (-not $login.token) { throw "Connexion administrateur impossible." }

$token = $login.token
$files = Get-ChildItem $csvDir -Filter '*.csv' | Sort-Object Name

$done = @{}
if (Test-Path $logPath) {
    Import-Csv $logPath | ForEach-Object { $done[$_.Country] = $true }
}

$created = 0; $skipped = 0; $similar = 0; $errors = 0; $processed = 0

foreach ($file in $files) {
    $code = $file.BaseName
    if ($done.ContainsKey($code)) { continue }

    $raw = & curl.exe -s -X POST "$api/admin/institutions/import" `
        -H "Authorization: Bearer $token" -H "Accept: application/json" `
        -F "file=@$($file.FullName)" --max-time 300

    $ok = $false
    try {
        $data = $raw | ConvertFrom-Json
        if ($data.report) {
            $created += $data.report.created
            $skipped += $data.report.skipped
            $similar += $data.report.similar
            $errors += $data.report.errors.Count
            $ok = $true
        }
    } catch { }

    [pscustomobject]@{
        Country = $code
        Ok = $ok
        Created = if ($ok) { $data.report.created } else { 0 }
        Skipped = if ($ok) { $data.report.skipped } else { 0 }
        Similar = if ($ok) { $data.report.similar } else { 0 }
        Errors = if ($ok) { $data.report.errors.Count } else { 1 }
    } | Export-Csv -Path $logPath -Append -NoTypeInformation -Encoding UTF8

    $processed++

    if ($processed % 20 -eq 0) {
        Write-Output "[$processed] créés=$created ignorés=$skipped doublons=$similar erreurs=$errors"
    }
}

Write-Output "TERMINÉ · pays traités=$processed · créés=$created · ignorés=$skipped · doublons probables=$similar · erreurs=$errors"
