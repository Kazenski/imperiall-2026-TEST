<#
  sync-staging.ps1 — Traz para o staging (dev) tudo o que está em produção (main).

  Use depois de um hotfix feito direto em main, para que dev não fique para trás
  e o próximo promote.ps1 consiga fazer fast-forward.

  Uso:
    powershell -ExecutionPolicy Bypass -File tools\deploy\sync-staging.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $root

if (git status --porcelain) {
    Write-Error "Há alterações não commitadas. Commite ou guarde (git stash) antes de sincronizar."
}

$atual = (git rev-parse --abbrev-ref HEAD).Trim()
git fetch origin --prune
git checkout dev
git pull --ff-only origin dev
git merge origin/main -m "chore: sincronizar staging (dev) com produção (main)"
if ($LASTEXITCODE -ne 0) { Write-Error "Conflitos ao mesclar main em dev. Resolva e faça push manualmente." }
git push origin dev
Write-Output "Staging sincronizado: dev @ $((git rev-parse --short HEAD).Trim()) -> https://staging.imperiallworld.com"

if ($atual -ne 'dev') { git checkout $atual | Out-Null }
