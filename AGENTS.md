# AGENTS.md — Padrão de trabalho neste repositório

Guia para qualquer IA (ou pessoa) que for alterar este projeto. Leia antes de mexer.
Resumo em uma frase: **SPA estática em JS puro + Supabase, publicada no Vercel; trabalhe na
`dev`, valide no staging, promova para `main`, registre no CHANGELOG com versão semântica.**
É o mesmo padrão do site `profkazenski.com` (repositório `siteKazenski-supabase`).

---

## 1. O que é o projeto

**Imperiall World** (`imperiallworld.com`): painel/VTT do RPG de mesa do Mestre — fichas de
personagem, mochila, habilidades, constelação, crafting, pets, reputação, comércio, arena
hexagonal, mapa-múndi (Leaflet), chat de sessão, manual de regras, cadastros do Mestre e
Painel Admin (backoffice, balanceamento, backups, usuários).

| Camada | Tecnologia | Observação |
|---|---|---|
| Front | HTML + CSS + **JS ES Modules sem bundler** | `index.html` (SPA com **rotas reais** via History API; telas em `js/core/rotas.js`, carregadas sob demanda por `window.showTab`), `style.css`, `js/**` |
| Estilo | Tailwind via CDN + classes próprias em `style.css` | **Tema claro/escuro por tokens**: `html[data-tema]` define `--c-slate-*`, `--c-amber-*`, `--c-white` e tons 300–500 das cores de estado (`style.css` topo); o `tailwind.config` inline do `index.html` aponta a paleta para esses tokens — por isso `bg-slate-900`, `text-amber-400`… seguem o tema em todos os módulos. Não use hex fixo nem `bg-[#…]`: use as classes slate/amber. Fontes `Cinzel` (títulos) e `Inter` (texto); Font Awesome; Lucide; Leaflet |
| Backend | **Supabase** (Postgres + RLS + Auth Google + Storage + Realtime) | Projeto `imperiall-2027` (`cslvpznnirxekalarqid`, sa-east-1) |
| Compat | `js/core/*-compat.js` emulam a API do Firebase sobre o Supabase | Ver §4 — ponto mais sensível do código |
| Deploy | **Vercel** ligado ao GitHub `Kazenski/imperiall-2026-TEST` | `dev` → staging, `main` → produção (§7) |

O projeto **foi migrado do Firebase** (projeto `kazenski-a1bb2`, compartilhado com o site do
professor) em dezembro/2026. Muitos nomes ainda dizem "Firebase/Firestore"; a verdade é
Supabase. Não reintroduza SDK Firebase (`tools/check_sem_firebase.js` barra isso).

---

## 2. Regras de ouro

1. **Nunca commite direto em `main`.** Trabalhe em `dev`, teste em `staging.imperiallworld.com`,
   promova (§7). Hotfix em `main` só com `tools/deploy/sync-staging.ps1` logo depois.
2. **Toda mudança no banco vira migration** em `supabase/migrations/AAAAMMDDHHMMSS_nome.sql`,
   idempotente, **e** é espelhada em `supabase/schema.sql` e `supabase/rls_policies.sql` (§5).
   O usuário aplica no SQL Editor — avise-o explicitamente.
3. **RLS é a segurança.** Toda tabela nova tem RLS habilitado e políticas explícitas por operação.
   Nunca use `using (true)` para escrita. Sem service-role no front.
4. **Rode a suíte antes de commitar:** `powershell -ExecutionPolicy Bypass -File tools\check_all.ps1`.
   Não use `node --check *.js` (não valida módulos ESM).
5. **Registre no CHANGELOG** (§8) e regenere `changelog.json` com `python tools/build_changelog.py`.
6. **UI não depende de realtime** para refletir o que o próprio usuário acabou de gravar:
   atualize o estado local após o `await` e, se possível, releia com `getDoc`.
7. **Não quebre o que existe.** Preserve as APIs em `window.*` (`window.showTab`, `window.arena`,
   `window.userAdminTools`, `window.buTools`, `window.firebaseTools`…): o HTML usa `onclick` nelas.
8. Textos de interface, commits e comentários em **português do Brasil**.

---

## 3. Estrutura

```
index.html                 SPA (login Google, nav superior, sidebar do personagem + Hub/chat, containers das abas). Tem <base href="/">: caminhos relativos resolvem da raiz em qualquer rota
style.css                  estilos globais, variáveis :root, animações
js/main.js                 cérebro: auth, caches, ROTEADOR (navegar/showTab, popstate, import() dinâmico), menus derivados de rotas.js, relógio do mundo, chat
js/core/rotas.js           tabela de rotas: id, URL (/mundo/deuses, /ficha/mochila, /mestre/dash…), grupo de menu, papel exigido, módulo e render. Tela nova = uma linha aqui
js/core/navegacao.js       casca desktop: sidebar única em sanfona (recolhível), gaveta do personagem à direita, breadcrumb — derivada de rotas.js
js/core/paleta.js          busca Ctrl+K (telas + NPCs, criaturas, deuses, raças, classes, subclasses via registrarFonte)
js/core/vitrine.js         padrão das páginas de listagem (grade de cartões + detalhe com URL /…/<id>); use em qualquer compêndio novo em vez de HTML próprio
js/core/                   firebase.js (fachada), supabase.js, *-compat.js, state.js, utils.js, calculos.js
js/tabs/                   abas da ficha (painelFichas, mochila, habilidades, arena, mapa, comercio…)
js/aoMestre/               cadastros do Mestre (itens, NPCs, monstros, sets, comandos); criarHistorias.js = Grimório
                           (livro de campanhas) + grimorioFormato.js (importar/exportar Markdown Grimório)
docs/grimorio-formato.md   manual público do formato de importação (servido em /docs/…; botão "Manual para IA")
js/admin/                  Painel Admin (backoffice, lojas, constelações, pets, usuários, backups, mapa-arquiteto)
js/manualRegras/, js/oMundo/, js/inicio/, js/atualizacoes/, js/aoJogador/
supabase/schema.sql        tabelas (documentação viva)
supabase/rls.sql           funções de papel (app_uid, is_admin, is_mestre…)
supabase/rls_policies.sql  políticas (documentação viva)
supabase/migrations/       o que de fato se aplica no banco, em ordem
supabase/firebase-rules-legacy/  regras originais do Firebase (referência)
tools/                     validações, build do changelog, deploy; tools/migration (ignorado pelo git)
.github/workflows/         ci.yml (verificações) e promote.yml (staging → produção)
DEPLOY.md                  fluxo de publicação e domínios
CHANGELOG.md               histórico (append-only) · changelog.json (gerado)
```

---

## 4. Camada de compatibilidade Firebase → Supabase (leia antes de tocar em dados)

Todo módulo importa de `js/core/firebase.js`, que só reexporta os compat:

- **`firestore-compat.js`**: `collection/doc/getDoc/getDocs/setDoc/updateDoc/deleteDoc/addDoc/
  onSnapshot/query/where/orderBy/limit/serverTimestamp/increment/deleteField/arrayUnion/arrayRemove/
  documentId/writeBatch/runTransaction/Timestamp`.
  - **Cada "coleção" é uma tabela** `public.<nome_em_minusculas>` (`rpg_Npcs` → `rpg_npcs`) com
    `id text pk, data jsonb, parent_id text, created_at, updated_at`. O documento inteiro vive em `data`.
  - Subcoleção `a/{id}/b` vira tabela `a_b` com `parent_id = id` (PK composta). O código atual não usa
    subcoleções; as que vieram do Firestore (`rpg_combates_*`, `rpg_assentamentos_*`) são legado.
  - `doc(collectionRef)` sem id gera id novo (padrão `doc(collection(db,'x')).id`). Snapshots têm `.ref`.
  - Timestamps gravados como `{ "__ts": "ISO" }` e revividos como `Timestamp` (`.toDate()`, `.seconds`).
    `serverTimestamp()` usa o relógio do cliente.
  - `where/orderBy/limit` são aplicados **no cliente** após buscar a tabela inteira (paginada de 1000).
    `where(documentId(), 'in', ids)` funciona. `or()`/`startAfter()` são no-op.
  - `onSnapshot` = leitura inicial + `postgres_changes` (toda tabela está na publicação realtime).
  - `setDoc(..., {merge:true})` faz merge profundo; `increment/arrayUnion` dentro de `setDoc` também são
    resolvidos. `updateDoc` aceita caminhos pontilhados (`mochila.${id}`) com sentinelas.
  - **`runTransaction`**: leituras na hora, escritas **enfileiradas** e aplicadas depois que a função
    termina (um `throw` aborta tudo). Não há lock no banco — é read-modify-write em série.
  - `writeBatch` não é atômico (executa em série).
- **`auth-compat.js`**: `onAuthStateChanged` dispara 1× e depois só quando o usuário muda.
  `signInWithGoogle(auth)` (único método de login). `user.uid` = `app_metadata.firebase_uid` quando a
  conta foi **vinculada** a um usuário antigo (Painel Admin → Controle de Usuários), senão o id Supabase.
- **`storage-compat.js`**: bucket único **`site`** (público). `ref(storage, caminho | URL)` — aceita a URL
  pública (ou a antiga do Firebase) para `deleteObject`. `getDownloadURL` devolve a URL pública.
- **`rtdb-compat.js`**: emula o chat (`session_chats/{sessionId}`) sobre `rpg_chat_mensagens`
  (`parent_id` = sessão, INSERT via realtime, `limitToLast(n)`). `serverTimestamp()` vira epoch ms.

Papéis vêm de `rpg_users.data.role` (`jogador` | `mestre` | `admin`); o e-mail do admin em
`js/core/state.js` (`ADMIN_EMAIL`) é sempre admin. No SQL use `public.is_admin()`, `is_mestre()`,
`is_authenticated()`, `app_uid()`, `app_email()`, `app_role()` (definidas em `supabase/rls.sql`).
Só admin altera `role` (trigger `rpg_users_protege_role`).

---

## 5. Como adicionar uma tabela (checklist)

1. `supabase/migrations/<timestamp>_<nome>.sql` com:
   `create table if not exists` (modelo do §4) · trigger `set_updated_at` · `enable row level security` ·
   `drop policy if exists` + `create policy` para `sel/ins/upd/del` · inclusão na publicação realtime ·
   `notify pgrst, 'reload schema';`
2. Espelhar a tabela em `schema.sql` e as políticas em `rls_policies.sql`.
3. Padrão de políticas (ajuste ao caso):
   - leitura por logados: `for select to anon, authenticated using ((select public.is_authenticated()))`
   - escrita do Mestre: `with check ((select public.is_mestre()))`; do Admin: `is_admin()`
   - edição pelo dono: `data->>'jogadorUid' = (select public.app_uid())`
4. Testar com a anon key: `GET /rest/v1/<tabela>` sem login deve vir vazio/401; `POST` anônimo 401/42501.
5. Dizer ao usuário para rodar a migration no SQL Editor.

---

## 6. Front-end: convenções

- **Módulo por área**, `export function render…Tab()`, estado em `globalState` (`js/core/state.js`) e
  caches em `globalState.cache.*` (Maps). Listeners idempotentes; delegação de clique para listas
  renderizadas por `innerHTML`.
- **Sempre `escapeHTML()`** (`js/core/utils.js`) em qualquer valor vindo do banco/usuário dentro de
  template string.
- Tailwind só para utilitários; nada de classes dinâmicas montadas por string (o CDN não gera o que não vê).
- Paleta base slate-950/900/800 e `#020617`; acentos: âmbar (Mestre/geral), vermelho (Ao Mestre),
  roxo (Admin), esmeralda/azul (jogador).
- Sem `console.log` de depuração em código final; `console.warn/error` com prefixo `[Área]`.
- Ambiente: `window.__APP_ENV__` (`production` | `preview` | `local`) e `window.__APP_BUILD__`
  vêm de `js/core/config.js`, gerado no build (`tools/build_config.js`). Produção em `*.vercel.app`
  redireciona para `imperiallworld.com` (script no `<head>`); fora de produção aparece o selo STAGING.

---

## 7. Fluxo de trabalho e deploy

```
dev  ──push──▶ CI + staging.imperiallworld.com ──testar──▶ promover ──▶ main ──▶ imperiallworld.com
```

1. `git checkout dev` → alterar → `tools\check_all.ps1` → commit → `git push origin dev`.
2. Validar em **https://staging.imperiallworld.com** (selo laranja STAGING · branch @ sha).
3. Promover: GitHub → Actions → **"Promover staging → produção"** (exige CI verde; fast-forward),
   ou `powershell -ExecutionPolicy Bypass -File tools\deploy\promote.ps1`.
4. Staging e produção usam **o mesmo banco** Supabase: aplique migrations antes de promover
   código que dependa delas.

Commits: `tipo(escopo): resumo` + corpo + linha `Arquivos: a, b, c`.
Tipos: `feat`, `fix`, `refactor`, `chore`, `docs`, `style`, `test`.

---

## 8. Versionamento e CHANGELOG

Semântico, **`MAJOR.MINOR.PATCH`**: correção = PATCH; funcionalidade/tabela/tela nova = MINOR;
mudança incompatível ou migração de plataforma = MAJOR (a migração Firebase → Supabase é a **2.0.0**).

- Uma entrada por versão em `CHANGELOG.md`, no topo, formato:
  `## [vX.Y.Z] — AAAA-MM-DD` → `### Escopo` → `### Adicionado/Alterado/Corrigido` →
  `### Arquivos tocados` → `### Verificado`. Não edite entradas antigas (append-only).
- Depois: `python tools/build_changelog.py` (gera `changelog.json`, commitado junto).

---

## 9. Armadilhas conhecidas

- `node --check` em `.js` com `import` **não valida nada** → use `tools/check_syntax.ps1`.
- `python -m http.server` não faz rewrite de SPA: abra `/index.html`.
- Login é **só Google**; a sessão fica no `localStorage` por origem (por isso o redirect de domínio).
- Conta nova = perfil `rpg_users/{uid}` com `role: jogador`. Para ela ver fichas antigas, o admin
  vincula em Painel Admin → Controle de Usuários (RPC `vincular_conta_legada`); o jogador precisa
  sair e entrar de novo (o JWT ganha `firebase_uid`).
- `rpg_sessions` quase nunca tem `ownerUid` (herança do Firebase): na prática o Mestre da arena é
  quem tem `isAdmin`/`mestre`.
- `tools/migration/` é ignorado pelo git (contém segredos: token do Google do Firebase antigo, token
  de gerência do Supabase). Nunca commite tokens/chaves. A anon key é pública por natureza; a
  service-role **nunca** vai ao front.

---

## 10. Antes de encerrar uma tarefa

- [ ] `tools\check_all.ps1` passou
- [ ] Migration criada + `schema.sql`/`rls_policies.sql` atualizados (se mexeu no banco) e usuário avisado
- [ ] CHANGELOG + `changelog.json` atualizados com a versão correta (§8)
- [ ] Commit em `dev`, testado no staging, promovido (ou dito ao usuário que está pronto para promover)
- [ ] Resposta ao usuário em português, curta, dizendo o que mudou, o que falta dele e onde testar
