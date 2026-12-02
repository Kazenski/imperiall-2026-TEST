// Garante que nenhum arquivo do front volte a importar o SDK do Firebase (gstatic) ou a
// apontar para o Storage antigo. Toda leitura/escrita passa por js/core/firebase.js
// (camada de compatibilidade sobre o Supabase). Uso: node tools/check_sem_firebase.js
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const proibidos = [
    { re: /gstatic\.com\/firebasejs/i, msg: 'import do SDK do Firebase (gstatic)' },
    { re: /firebasestorage\.googleapis\.com/i, msg: 'URL do Firebase Storage antigo', ignorar: ['js/core/storage-compat.js'] },
    { re: /firebaseio\.com/i, msg: 'URL do Realtime Database antigo' },
];

function* arquivos(dir) {
    for (const nome of fs.readdirSync(dir)) {
        if (['.git', 'node_modules', 'tools', 'supabase', 'imagens', 'audios'].includes(nome)) continue;
        const p = path.join(dir, nome);
        if (fs.statSync(p).isDirectory()) yield* arquivos(p);
        else if (/\.(js|html|css)$/i.test(nome)) yield p;
    }
}

let erros = 0;
for (const arq of arquivos(raiz)) {
    const rel = path.relative(raiz, arq).replace(/\\/g, '/');
    const texto = fs.readFileSync(arq, 'utf8');
    for (const p of proibidos) {
        if (p.ignorar && p.ignorar.includes(rel)) continue;
        const linhas = texto.split('\n');
        linhas.forEach((l, i) => { if (p.re.test(l)) { console.log(`  ERRO ${rel}:${i + 1}: ${p.msg}`); erros++; } });
    }
}
if (erros) { console.log(`\n${erros} ocorrencia(s) do Firebase no front.`); process.exit(1); }
console.log('  ok   nenhum SDK/URL do Firebase no front');
