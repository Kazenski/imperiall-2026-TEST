# Changelog

Todas as alterações relevantes neste projeto são documentadas neste arquivo (append-only).

## [v2.0.0] — 2026-12-02
### Escopo
**Migração Firebase → Supabase + Vercel**, na mesma stack e organização do site `profkazenski.com`.
O código das abas, cadastros e painéis foi preservado; o que mudou é a camada de dados
(`js/core/*-compat.js` sobre o Supabase), o login (só Google), a infraestrutura (Vercel com
staging/produção, CI, promoção) e as práticas do repositório (AGENTS.md, migrations, CHANGELOG). **MAJOR**.

### Adicionado
- **Camada de compatibilidade** (`js/core/`): `supabase.js`, `firestore-compat.js` (coleções como tabelas
  JSONB; `doc(colRef)` com auto-id; `snapshot.ref`; `documentId()`; `Timestamp.seconds`;
  `runTransaction` com escritas enfileiradas; sentinelas `increment/arrayUnion` também em `setDoc`),
  `auth-compat.js` (`signInWithGoogle`), `storage-compat.js` (bucket `site`; `ref(storage, URL)`),
  `rtdb-compat.js` (chat das sessões sobre `rpg_chat_mensagens` com realtime), `config.js`.
- **Login com Google** (tela única). Perfil `rpg_users/{uid}` criado no 1º acesso com `role: jogador`.
- **Painel Admin → Controle de Usuários** reescrito: lista de contas (antiga / nova / vinculada), troca de
  cargo e **vinculação de conta antiga** (RPC `vincular_conta_legada`: a conta Google herda o UID do
  Firebase e volta a ver suas fichas).
- **Banco** (`supabase/migrations/`): `20261202200000_base_imperiall.sql` (funções de papel, trigger
  `set_updated_at`, `rpg_chat_mensagens`, `rpg_tipos`, proteção do cargo, RPC de vínculo, bucket `site` +
  políticas de Storage), `20261202200100_tabelas_firestore.sql` (tabelas vindas do Firestore),
  `20261202200200_rls_policies.sql` (RLS de todas as tabelas + realtime).
- **Infra**: `vercel.json` (build `node tools/build_config.js` + rewrite de SPA), `.github/workflows/ci.yml`
  e `promote.yml` (staging → produção), `tools/deploy/*.ps1`, `tools/check_all.ps1`,
  `tools/check_sem_firebase.js`, `AGENTS.md`, `DEPLOY.md`.

### Alterado
- Todos os módulos passaram a importar **só** de `js/core/firebase.js` (antes 29 arquivos importavam o SDK
  do Firebase direto do CDN).
- URLs fixas do Firebase Storage (placeholder `envio.png`, mapa-múndi) apontam para o Storage do Supabase;
  checagens `.includes('firebasestorage')` viraram `.includes('/storage/v1/object/')`.
- `index.html`: `config.js`, redirect `*.vercel.app`/`www` → `imperiallworld.com` em produção, selo STAGING.

### Removido
- Cadastro por e-mail/senha e criação de contas em lote (app Firebase secundário).
- `mapa-godmode.html` e `mapa-original.html` (páginas legadas, não linkadas e já quebradas).
- `CNAME` do GitHub Pages (a publicação passa a ser pelo Vercel).

### Dados migrados
- Firestore → Postgres: coleções `rpg_*` (inclusive `*_backup`), `historias_mestre`, `musicas_rpg`,
  `setsEspeciais`, com subcoleções legadas. Firebase Storage → bucket `site` (só arquivos referenciados
  pelos documentos/código). URLs reescritas nos dados.

### Arquivos tocados
- js/core/*, js/main.js, js/admin/CadastroUsers.js, js/** (imports), index.html, style.css, vercel.json,
  package.json, .gitignore, .github/workflows/*, tools/*, supabase/*, AGENTS.md, DEPLOY.md, CHANGELOG.md

### Verificado
- `tools/check_all.ps1`: 80 módulos ESM válidos, nenhum SDK/URL do Firebase no front, HTML balanceado.
- Banco: 113 tabelas, 4.930 linhas importadas (105 coleções + 6 subcoleções legadas), 452 políticas, 113 tabelas
  na publicação realtime. Com a anon key sem login: `GET` devolve vazio e `POST` recebe 42501.
- Storage: 1.189 arquivos (1,13 GB) no bucket `site`; 3.047 URLs reescritas nos documentos; 154 referências
  já apontavam para arquivos inexistentes no Firebase (404) e ficaram como estavam.
- Vercel: build `node tools/build_config.js` gera `config.js` com as variáveis do ambiente; preview sem proteção.
