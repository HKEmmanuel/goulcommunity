#requires -Version 5.1
<#
    Smoke test end-to-end de la pile GOULCOMMUNITY.

    Vérifie que le frontend Next.js répond, qu'il rend bien les données servies
    par l'API Laravel, que les routes privées redirigent, puis effectue une
    connexion complète (NextAuth -> Sanctum) et un appel authentifié.

    Usage : pwsh -File scripts/smoke-web.ps1
#>
$ErrorActionPreference = 'Stop'
$web = 'http://127.0.0.1:3000'
$failures = @()

function Check([string]$label, [scriptblock]$test) {
    try {
        $result = & $test
        if ($result -eq $true -or $result -eq $null) {
            Write-Output "  OK   $label"
        } else {
            Write-Output "  FAIL $label -> $result"
            $script:failures += $label
        }
    } catch {
        Write-Output "  FAIL $label -> $($_.Exception.Message)"
        $script:failures += $label
    }
}

Write-Output "== Pages publiques =="
foreach ($path in '/', '/etablissements', '/clubs', '/blog', '/recherche?q=ESGIS') {
    Check "GET $path" {
        $r = Invoke-WebRequest -Uri "$web$path" -TimeoutSec 30 -UseBasicParsing
        if ($r.StatusCode -ne 200) { return "status $($r.StatusCode)" }
        if ($r.Content -notmatch 'GOULCOMMUNITY') { return 'brand missing' }
        $true
    }
}

Check "detail etablissement (donnees importees)" {
    $r = Invoke-WebRequest -Uri "$web/etablissements/universite-de-lome" -TimeoutSec 30 -UseBasicParsing
    if ($r.StatusCode -ne 200) { return "status $($r.StatusCode)" }
    if ($r.Content -notmatch 'Universit') { return 'institution name missing' }
    $true
}

Check "blog : article lisible depuis la liste" {
    $list = Invoke-WebRequest -Uri "$web/blog" -TimeoutSec 30 -UseBasicParsing
    if ($list.StatusCode -ne 200) { return "status $($list.StatusCode)" }

    $match = [regex]::Match($list.Content, 'href="/blog/([a-z0-9-]+)"')
    if (-not $match.Success) { return 'aucun article publie dans la liste' }

    $article = Invoke-WebRequest -Uri "$web/blog/$($match.Groups[1].Value)" -TimeoutSec 30 -UseBasicParsing
    if ($article.StatusCode -ne 200) { return "fiche article status $($article.StatusCode)" }
    if ($article.Content -notmatch '<h1') { return 'titre article absent' }
    $true
}

Check "annuaire : villes du pays selectionne" {
    $r = Invoke-WebRequest -Uri "$web/etablissements?country=TG" -TimeoutSec 30 -UseBasicParsing
    if ($r.StatusCode -ne 200) { return "status $($r.StatusCode)" }
    # Le champ Ville est desormais un composant client : on verifie son libelle...
    if ($r.Content -notmatch 'Toutes les villes de') { return 'libelle ville non restreint au pays' }
    # ... puis la source de donnees reellement utilisee par ce composant.
    $cities = Invoke-RestMethod -Uri "$web/api/institutions/cities?country=TG" -TimeoutSec 20
    $names = ($cities.cities | ForEach-Object { $_.name }) -join ','
    if ($names -notmatch 'Lom') { return "villes du Togo absentes: $names" }
    $true
}

Write-Output "== Routes privees (non connecte) =="
foreach ($path in '/dashboard', '/admin', '/gestion/club/techclub-esgis') {
    Check "$path redirige vers la connexion" {
        $r = Invoke-WebRequest -Uri "$web$path" -TimeoutSec 30 -UseBasicParsing -MaximumRedirection 0 -ErrorAction SilentlyContinue
        if ($r -and $r.StatusCode -eq 200) { return 'no redirect' }
        $true
    }
}

Write-Output "== API protegee (non connecte) =="
Check "GET /api/feed sans session -> 401" {
    try {
        $r = Invoke-WebRequest -Uri "$web/api/feed" -TimeoutSec 20 -UseBasicParsing
        return "status $($r.StatusCode)"
    } catch {
        if ($_.Exception.Response.StatusCode.value__ -eq 401) { return $true }
        return "unexpected $($_.Exception.Message)"
    }
}

Write-Output "== Connexion complete (NextAuth -> Laravel Sanctum) =="
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

Check "CSRF NextAuth" {
    $csrf = Invoke-RestMethod -Uri "$web/api/auth/csrf" -WebSession $session -TimeoutSec 20
    if (-not $csrf.csrfToken) { return 'no csrf token' }
    $script:csrfToken = $csrf.csrfToken
    $true
}

Check "callback credentials (admin)" {
    $body = @{
        csrfToken = $script:csrfToken
        email     = 'admin@goulcommunity.tg'
        password  = 'Admin2024!'
        json      = 'true'
    }
    $r = Invoke-WebRequest -Uri "$web/api/auth/callback/credentials" -Method Post -Body $body -WebSession $session -TimeoutSec 30 -UseBasicParsing
    if ($r.StatusCode -ge 400) { return "status $($r.StatusCode)" }
    if ($session.Cookies.GetCookies($web).Count -eq 0) { return 'no session cookie' }
    $true
}

Check "session expose le role (sans le jeton)" {
    $s = Invoke-RestMethod -Uri "$web/api/auth/session" -WebSession $session -TimeoutSec 20
    if ($s.user.systemRole -ne 'SUPER_ADMIN') { return "role=$($s.user.systemRole)" }
    if ($s.apiToken -or $s.user.apiToken) { return 'TOKEN LEAKED TO CLIENT' }
    $true
}

Check "appel authentifie via le proxy BFF" {
    $me = Invoke-RestMethod -Uri "$web/api/users/me" -WebSession $session -TimeoutSec 20
    if ($me.user.email -ne 'admin@goulcommunity.tg') { return "email=$($me.user.email)" }
    $true
}

Check "tableau de bord rendu connecte" {
    $r = Invoke-WebRequest -Uri "$web/dashboard" -WebSession $session -TimeoutSec 30 -UseBasicParsing
    if ($r.StatusCode -ne 200) { return "status $($r.StatusCode)" }
    $true
}

Write-Output ""
if ($failures.Count -eq 0) {
    Write-Output "RESULTAT : tous les controles sont passes."
    exit 0
}

Write-Output "RESULTAT : $($failures.Count) echec(s) -> $($failures -join '; ')"
exit 1
