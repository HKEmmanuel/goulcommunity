#requires -Version 5.1
<#
    Régénère src/lib/flag-codes.ts à partir des fichiers présents dans
    public/flags.

    À lancer après avoir copié un nouveau jeu de drapeaux SVG.
    Usage : pwsh -File scripts/gen-flag-codes.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$flagsDir = Join-Path $root 'public\flags'
$target = Join-Path $root 'src\lib\flag-codes.ts'

if (-not (Test-Path $flagsDir)) {
    throw "Dossier introuvable : $flagsDir"
}

$codes = Get-ChildItem $flagsDir -Filter *.svg |
    Where-Object { $_.BaseName -match '^[a-z]{2}$' } |
    ForEach-Object { $_.BaseName } |
    Sort-Object

if ($codes.Count -eq 0) {
    throw "Aucun drapeau à deux lettres trouvé dans $flagsDir"
}

$lines = ($codes | ForEach-Object { '  "' + $_ + '",' }) -join "`n"

$body = @"
/**
 * Codes pays pour lesquels un drapeau SVG est disponible dans ``public/flags``.
 *
 * Fichier **généré** par scripts/gen-flag-codes.ps1 : chaque fichier
 * ``public/flags/<code>.svg`` à deux lettres devient une entrée. Ne pas éditer
 * à la main.
 *
 * Pourquoi une liste explicite ? Les drapeaux emoji ne s'affichent pas sur
 * Windows : le système rend les lettres régionales (« TG »). Les images SVG
 * garantissent un rendu identique partout, et cette liste permet de savoir si
 * une image existe sans requête réseau ni ``onError`` côté client.
 */

export const FLAG_CODES: ReadonlySet<string> = new Set([
$lines
]);

/** Vrai si un drapeau SVG existe pour ce code pays. */
export function hasFlag(code?: string | null): boolean {
  if (!code) return false;

  return FLAG_CODES.has(code.trim().toLowerCase());
}
"@

$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($target, $body, $utf8)

Write-Output "$($codes.Count) codes écrits dans src/lib/flag-codes.ts"
