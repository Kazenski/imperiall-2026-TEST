# Deploy — Staging e Produção (Vercel)

O Vercel está ligado ao repositório GitHub `Kazenski/imperiall-2026-TEST` e publica
**automaticamente a cada push**. O ambiente é definido pela branch:

| Branch | Ambiente Vercel | URL fixa | Para quê |
|--------|-----------------|----------|----------|
| `dev`  | **Preview** (staging) | https://staging.imperiallworld.com <br> https://imperiallworld-git-dev-kazenskideveloper-3417.vercel.app | Testar coisas novas com segurança. Mostra o selo laranja **STAGING · dev @ sha**. |
| `main` | **Production** | https://imperiallworld.com <br> https://www.imperiallworld.com (redireciona) <br> https://imperiallworld.vercel.app | O que os jogadores usam. |
| outra branch / PR | Preview (URL temporária) | `imperiallworld-<hash>-….vercel.app` | Experimentos isolados. |

O build é só `node tools/build_config.js` (declarado em `vercel.json`): gera `js/core/config.js`
com `SUPABASE_URL` / `SUPABASE_ANON_KEY` do ambiente e `window.__APP_ENV__`/`__APP_BUILD__`.
Hoje Production e Preview apontam para o mesmo projeto Supabase (`imperiall-2027`); se um dia
quiser um banco de staging separado, basta trocar as variáveis do **Preview** no painel.

**Login automático (Google One Tap)** — opcional. Defina a variável `GOOGLE_CLIENT_ID` no Vercel
(Production e Preview) com o *Client ID* OAuth usado no provedor Google do Supabase
(Authentication → Providers → Google → Client ID). No Google Cloud Console, esse client precisa ter
`https://imperiallworld.com` e `https://staging.imperiallworld.com` em **Authorized JavaScript
origins**. Com isso, quem já está logado no Google entra no site sem clicar (`js/core/oneTap.js`);
sem a variável, nada muda (fica o botão "Entrar com Google"). A sessão do Supabase já é persistida:
quem entrou uma vez continua logado ao reabrir o site.

---

## Fluxo do dia a dia

```
trabalhar em dev  ──push──▶  staging.imperiallworld.com  ──testar──▶  promover  ──▶  imperiallworld.com
```

1. **Trabalhe na branch `dev`**
   ```powershell
   git checkout dev
   # ...edita, commita...
   git push origin dev
   ```
   Em ~10 s o Vercel publica no staging. O GitHub roda o **CI** (sintaxe ESM, lint, sem Firebase,
   integridade do HTML) e marca o commit com ✅/❌.

2. **Teste no staging.** O selo laranja no canto inferior esquerdo confirma o ambiente e o commit.

3. **Promova para produção** — escolha um dos dois:
   - **Pelo GitHub (sem terminal):** Actions → *Promover staging → produção* → *Run workflow*.
     Ele confere se o CI do `dev` passou e faz fast-forward de `main`.
   - **Pelo terminal:**
     ```powershell
     powershell -ExecutionPolicy Bypass -File tools\deploy\promote.ps1
     ```

   Produção fica **idêntica** ao commit testado no staging (fast-forward, sem merge novo).

### Hotfix direto em produção
Depois de um hotfix em `main`, sincronize o staging:
```powershell
powershell -ExecutionPolicy Bypass -File tools\deploy\sync-staging.ps1
```

---

## Supabase (banco)
Projeto `imperiall-2027` (`cslvpznnirxekalarqid`). Migrations ficam em `supabase/migrations/*.sql`
e são aplicadas no **SQL Editor** (ou pela Management API). Como staging e produção usam o mesmo
banco, aplique a migration **antes** de promover um código que dependa dela.

Auth: só **Google** (Authentication → Providers → Google). `Site URL` = `https://imperiallworld.com`;
Redirect URLs liberadas: `https://imperiallworld.com/**`, `https://staging.imperiallworld.com/**`,
`https://*.vercel.app/**`, `http://localhost:*/**`.

Storage: bucket público `site` (imagens de fichas, NPCs, itens, notícias, mapas de arena…).

## Domínio
- DNS em **Hostinger**. Registros necessários:

  | Tipo  | Nome      | Valor                  |
  |-------|-----------|------------------------|
  | A     | `@`       | `76.76.21.21`          |
  | CNAME | `www`     | `cname.vercel-dns.com` |
  | CNAME | `staging` | `cname.vercel-dns.com` |

- O GitHub Pages do repositório (antigo `CNAME`) deve ficar desativado após a troca do DNS.

## Comandos úteis
```powershell
cmd /c "npx -y vercel@latest ls imperiallworld"
cmd /c "npx -y vercel@latest domains inspect imperiallworld.com"
cmd /c "npx -y vercel@latest env ls --non-interactive"
```
