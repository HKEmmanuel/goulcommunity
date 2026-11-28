#requires -Version 5.1
<#
    Vérifie l'accès aux espaces privés pour chaque profil réel de la base.

    Chaque utilisateur se connecte via NextAuth (donc via Laravel), puis on
    contrôle que les pages de son périmètre répondent 200 et que les pages hors
    périmètre ne fuient pas (404 ou redirection).

    Usage : pwsh -File scripts/smoke-roles.ps1
#>
$ErrorActionPreference = 'Stop'
$web = 'http://127.0.0.1:3000'
$failures = @()

function New-Session([string]$email, [string]$password) {
    $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $csrf = Invoke-RestMethod -Uri "$web/api/auth/csrf" -WebSession $session -TimeoutSec 20
    $body = @{ csrfToken = $csrf.csrfToken; email = $email; password = $password; json = 'true' }
    Invoke-WebRequest -Uri "$web/api/auth/callback/credentials" -Method Post -Body $body -WebSession $session -TimeoutSec 30 -UseBasicParsing | Out-Null
    return $session
}

function Expect-Page([string]$label, $session, [string]$path, [int[]]$allowed) {
    try {
        $r = Invoke-WebRequest -Uri "$web$path" -WebSession $session -TimeoutSec 30 -UseBasicParsing -MaximumRedirection 0 -ErrorAction SilentlyContinue
        $code = if ($r) { $r.StatusCode } else { 0 }
    } catch {
        $code = [int]$_.Exception.Response.StatusCode.value__
    }

    if ($allowed -contains $code) {
        Write-Output "  OK   $label -> $path ($code)"
    } else {
        Write-Output "  FAIL $label -> $path ($code, attendu $($allowed -join '/'))"
        $script:failures += "$label $path ($code)"
    }
}

Write-Output "== Super administrateur =="
$admin = New-Session 'admin@goulcommunity.tg' 'Admin2024!'
Expect-Page 'admin' $admin '/admin' @(200)
Expect-Page 'admin' $admin '/admin/etablissements' @(200)
Expect-Page 'admin' $admin '/admin/utilisateurs' @(200)
Expect-Page 'admin' $admin '/dashboard' @(200)

Write-Output "== Président de club (TechClub ESGIS) =="
$president = New-Session 'president.techclub@esgis.org' 'Club2024!'
Expect-Page 'president' $president '/gestion/club/techclub-esgis' @(200)
Expect-Page 'president' $president '/gestion/club/techclub-esgis/publications' @(200)
Expect-Page 'president' $president '/gestion/club/techclub-esgis/equipe' @(200)
Expect-Page 'president' $president '/admin' @(0, 307, 308)
Expect-Page 'president' $president '/dashboard' @(200)

Write-Output "== Gestionnaire d'établissement (ESGIS) =="
$recteur = New-Session 'recteur@univ-lome.tg' 'Univ2024!'
Expect-Page 'recteur' $recteur '/gestion/institution/universite-de-lome' @(200)
Expect-Page 'recteur' $recteur '/gestion/institution/universite-de-lome/publications' @(200)

Write-Output "== Étudiant =="
$student = New-Session 'amadou@demo.tg' 'Student2024!'
Expect-Page 'etudiant' $student '/dashboard' @(200)
Expect-Page 'etudiant' $student '/dashboard/fil-actualite' @(200)
Expect-Page 'etudiant' $student '/dashboard/abonnements' @(200)
Expect-Page 'etudiant' $student '/dashboard/notifications' @(200)
Expect-Page 'etudiant' $student '/dashboard/parametres' @(200)
Expect-Page 'etudiant' $student '/admin' @(0, 307, 308)
Expect-Page 'etudiant' $student '/gestion/club/techclub-esgis' @(404)

Write-Output ""
if ($failures.Count -eq 0) {
    Write-Output "RESULTAT : tous les controles de role sont passes."
    exit 0
}

Write-Output "RESULTAT : $($failures.Count) echec(s) -> $($failures -join '; ')"
exit 1
