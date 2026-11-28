# Publie le dépôt local sur un dépôt distant (GitHub, GitLab, Bitbucket).
#
#   .\scripts\push-github.ps1 -Url "git@github.com:utilisateur/goulcommunity.git"
#   .\scripts\push-github.ps1 -Url "https://github.com/utilisateur/goulcommunity.git"
#
# Le dépôt distant doit exister et être VIDE (pas de README, pas de .gitignore) :
# un dépôt non vide ferait échouer le premier push.

param(
    [Parameter(Mandatory = $true)]
    [string]$Url,

    [string]$Branch = 'main'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path (Join-Path $root '.git'))) {
    throw "Aucun dépôt Git dans $root."
}

$current = (git rev-parse --abbrev-ref HEAD).Trim()

if ($current -ne $Branch) {
    throw "La branche courante est '$current' ; publiez '$Branch' ou passez -Branch '$current'."
}

if (git status --porcelain) {
    Write-Warning "Des modifications ne sont pas versionnées : elles ne partiront pas."
}

# Un dépôt distant ne peut être configuré qu'une fois.
$existing = git remote get-url origin 2>$null

if ($existing) {
    git remote set-url origin $Url
    Write-Output "Remote 'origin' mis à jour : $Url"
} else {
    git remote add origin $Url
    Write-Output "Remote 'origin' ajouté : $Url"
}

Write-Output "Envoi de la branche $Branch ..."
git push -u origin $Branch

Write-Output ""
Write-Output "Terminé. Dépôt publié sur : $Url"
