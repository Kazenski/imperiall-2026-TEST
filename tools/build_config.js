// Gera js/core/config.js a partir das variáveis de ambiente do Vercel.
// Permite apontar Production e Preview (branch dev) para projetos Supabase
// diferentes sem alterar código. Sem variáveis, mantém o config padrão.
//
// Ambientes (ver DEPLOY.md):
//   main -> Production (imperiallworld.com)
//   dev  -> Preview / staging (staging.imperiallworld.com)
const fs = require('fs');
const path = require('path');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;
// Opcional: Client ID OAuth do Google (o mesmo configurado no provedor Google do Supabase).
// Habilita o Google One Tap (login automático para quem já está logado no Google).
const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
const env = process.env.VERCEL_ENV || 'local';
const branch = process.env.VERCEL_GIT_COMMIT_REF || '';
const sha = (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7);
const buildAt = new Date().toISOString();

if (!url || !key) {
    console.log(`[build_config] SUPABASE_URL/ANON_KEY ausentes (env=${env}); mantendo config.js padrão.`);
    process.exit(0);
}

const out = `// Gerado automaticamente no build (${env}${branch ? ' / ' + branch : ''}${sha ? ' @ ' + sha : ''}). Não editar.
window.__SUPABASE_CONFIG__ = {
    VITE_SUPABASE_URL: ${JSON.stringify(url)},
    VITE_SUPABASE_ANON_KEY: ${JSON.stringify(key)},
    GOOGLE_CLIENT_ID: ${JSON.stringify(googleClientId)}
};
window.__APP_ENV__ = ${JSON.stringify(env)};
window.__APP_BUILD__ = { branch: ${JSON.stringify(branch)}, sha: ${JSON.stringify(sha)}, at: ${JSON.stringify(buildAt)} };
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'core', 'config.js'), out);
console.log(`[build_config] config.js gerado para ${env}${branch ? ' (' + branch + (sha ? '@' + sha : '') + ')' : ''} -> ${url}`);
