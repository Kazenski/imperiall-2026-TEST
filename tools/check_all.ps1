param([switch]$SkipNode)
$falhas = 0

$env:TZ = 'America/Sao_Paulo'

function Rodar($nome, $cmd) {
    Write-Output ""
    Write-Output "=== $nome ==="
    & cmd /c $cmd
    $code = $LASTEXITCODE
    if ($code -ne 0) { Write-Output ">>> FALHOU ($code)"; $script:falhas++ }
}

if (-not $SkipNode) {
    # NAO use `node --check *.js`: em arquivos .js com `import`, o Node detecta sintaxe de
    # modulo e sai com codigo 0 SEM VERIFICAR NADA. check_syntax.ps1 valida de verdade (.mjs).
    Rodar "sintaxe ESM de todos os .js" "powershell -NoProfile -ExecutionPolicy Bypass -File tools\check_syntax.ps1"
    Rodar "self-test do lint_colado" "node tools\test_lint_colado.js"
    Rodar "palavra-chave colada" "node tools\lint_colado.js js\main.js js\tabs\painelFichas.js js\tabs\arena.js js\admin\mapaArquiteto.js"
    Rodar "sem SDK do Firebase no front" "node tools\check_sem_firebase.js"
}

Write-Output ""
Write-Output "=== balanceamento do index.html ==="
python tools\html_balance.py
if ($LASTEXITCODE -ne 0) { Write-Output ">>> FALHOU"; $falhas++ }

Write-Output ""
if ($falhas -gt 0) {
    Write-Output "$falhas VERIFICACAO(OES) COM FALHA"
    exit 1
}
Write-Output "TODAS AS VERIFICACOES PASSARAM"
