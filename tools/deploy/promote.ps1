<#
  promote.ps1 — Promove o staging (dev) para produção (main) a partir da sua máquina.

  Uso:
    powershell -ExecutionPolicy Bypass -File tools\deploy\promote.ps1
    powershell -ExecutionPolicy Bypass -File tools\deploy\promote.ps1 -Merge   # permite merge commit

  O que faz:
    1. Garante que não há alterações locais pendentes.
    2. Roda a suíte de verificações (tools\check_all.ps1).
    3. Atualiza main por fast-forward a partir de origin/dev (ou merge, com -Merge).
    4. Faz push de main -> o Vercel publica em produção (imperiallworld.com).
    5. Volta para a branch em que você estava.

  Alternativa sem terminal: GitHub -> Actions -> "Promover staging -> produção".
#>
param([switch]$Merge, [switch]$SkipChecks)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $root

if (git status --porcelain) {
    Write-Error "Há alterações não commitadas. Commite ou guarde (git stash) antes de promover."
}

$atual = (git rev-parse --abbrev-ref HEAD).Trim()
git fetch origin --prune

if (-not $SkipChecks) {
    Write-Output "=== Verificações (check_all.ps1) ==="
    powershell -NoProfile -ExecutionPolicy Bypass -File tools\check_all.ps1
    if ($LASTEXITCODE -ne 0) { Write-Error "Verificações falharam. Corrija no dev antes de promover." }
}

git checkout main
git pull --ff-only origin main

git merge --ff-only origin/dev 2>$null
if ($LASTEXITCODE -ne 0) {
    if ($Merge) {
        git merge --no-ff origin/dev -m "release: promover staging (dev) para produção (main)"
        if ($LASTEXITCODE -ne 0) { Write-Error "Merge com conflitos. Resolva manualmente." }
    } else {
        git checkout $atual | Out-Null
        Write-Error "main tem commits que não estão em dev. Rode tools\deploy\sync-staging.ps1 primeiro, ou use -Merge."
    }
}

git push origin main
Write-Output ""
Write-Output "Produção atualizada: main @ $((git rev-parse --short HEAD).Trim())"
Write-Output "Acompanhe o deploy: https://vercel.com/kazenskideveloper-3417/imperiallworld"

if ($atual -ne 'main') { git checkout $atual | Out-Null }
