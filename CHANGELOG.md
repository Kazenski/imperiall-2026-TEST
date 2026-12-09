# Changelog

Todas as alterações relevantes neste projeto são documentadas neste arquivo (append-only).

## [v2.11.1] — 2026-12-09
### Escopo
Modo jogador: Início voltava em branco (painel fora da tela) e Mapa Mundi sem névoa de guerra. **PATCH**.

### Corrigido
- **Início do modo jogador em branco**: desde a fase B o `#main-sidebar` é a gaveta à direita (`width:0`; em < 1280 px `position:fixed` + `translateX(100%)`). A regra do modo jogador só forçava `display:flex; width:100%`, então o Início existia mas fora da tela. Agora `position:static; transform:none` com `!important`; ao ativar, limpa `kz-gaveta-aberta`/menu móvel/fundo escurecido; botão de recolher gaveta escondido.
- **Névoa de guerra ausente no celular**: a névoa é desenhada num `<canvas>` do Leaflet (`preferCanvas`) e a regra `#content-container canvas { max-width:100%; height:auto }` o deformava. Imagens e canvas dentro de `.leaflet-container` ficam fora dessa regra.

### Arquivos tocados
- style.css, js/mobile/modoJogador.js, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local: ativar modo jogador → painel em tela cheia (`position:static`, `transform:none`, 1000×570); canvas Leaflet simulado mantém 1200×800 e canvas comum continua limitado à largura.

## [v2.11.0] — 2026-12-09
### Escopo
Modo jogador: **Mapa Mundi** volta a aparecer (altura definida) e a **Arena** entra no celular em **modo leve** — acompanhar tokens/turnos/log em tempo real e se mover; sem ataques, habilidades, menu de contexto ou encerrar turno. Arena ganha arrasto e pinça por toque (e roda do mouse) em qualquer tela. **MINOR**.

### Corrigido
- **Mapa Mundi (celular) em preto**: a regra `height:auto + min-height` não dá altura definida, então o container do Leaflet (`h-full`) ficava com 0 px. Agora `calc(100dvh − 250px)` (mín. 340 px) e o container interno 100%; imagens do Leaflet fora do `max-width:100%`.

### Adicionado
- **Arena em modo leve** (`window.arena.modoLeve`, ativo com `body.modo-jogador`): HUD só com o botão de movimento; `toggleAction` de ataque/livre, `requestAttack` e menu de contexto bloqueados; skill tray, painel do Mestre e modal de ataque ocultos; aviso "Modo observador" no topo; viewport `calc(100dvh − 330px)`. Aba Arena volta à barra inferior do modo jogador.
- **Arena com Pointer Events**: um dedo arrasta o tabuleiro, dois dedos dão zoom (pinça), roda do mouse dá zoom; toque após arrasto não seleciona/move por engano.

### Arquivos tocados
- js/tabs/arena.js, js/mobile/modoJogador.js, style.css, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Depende de sessão ativa com arena — validar no celular/staging.

## [v2.10.1] — 2026-12-09
### Escopo
Login automático (Google One Tap, opcional por variável), personagem padrão, botão ☰ do topo funcional e rodada de correções do modo jogador (riscos na constelação, mochila mais densa, Grimório de Vínculos, nome no cabeçalho). **PATCH**.

### Adicionado
- `js/core/oneTap.js`: Google One Tap sobre `supabase.auth.signInWithIdToken` (nonce SHA-256, `auto_select`, FedCM). Só age se `GOOGLE_CLIENT_ID` estiver no build (`tools/build_config.js` → `config.js`); instruções em `DEPLOY.md`. Chamado quando não há sessão (`main.js`). A sessão do Supabase já persistia — quem entrou uma vez continua logado ao reabrir.
- Personagem padrão: além de restaurar o último usado (`personagemAtivoId`), jogador com **um único personagem** entra já com ele selecionado.

### Corrigido
- **Botão ☰ do topo não fazia nada**: `.kz-iconbtn { display:inline-flex }` vencia o `display:none` do desktop, então ele aparecia sem função. Agora tem função nas duas situações: no desktop recolhe/expande a sidebar (trilho de ícones, fica dourado quando recolhida); em telas estreitas abre a sidebar sobreposta.
- **Constelação (modo jogador) — "riscos"**: a regra `#content-container svg { height:auto }` achatava o `#connections-svg` (800×800) para ~150 px, jogando as linhas para o topo com os nós no lugar certo. SVGs de desenho (constelação, arena, mapa) ficam fora da regra.
- **Modo jogador — cabeçalho** mostrava sempre "Escolha um personagem": lia `selectedCharacterData.nome` em vez de `.ficha.nome`. Agora atualiza por evento `kz:personagem` (disparado em `updateGlobalBars`), sem depender de timer curto.
- **Mochila (modo jogador)**: 3 cartões por linha (ícones ~15% menores), rótulos/badges reduzidos, área de rolagem `calc(100dvh − 300px)` (mín. 60vh) → mais itens visíveis.
- **Meus Pets / Grimório de Vínculos (modo jogador)**: a grade `h-[800px]` deixava a lista com 800 px vazios e o botão lá embaixo. Agora lista com altura natural (máx. 40vh), botão logo abaixo, detalhe na largura toda e rolagem automática até ele ao tocar num vínculo — mesma receita da Arma Espiritual/Mochila.

### Arquivos tocados
- js/core/oneTap.js (novo), js/main.js, js/core/navegacao.js, js/mobile/modoJogador.js, tools/build_config.js, style.css, DEPLOY.md, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Sem harness visual nesta rodada (ajustes de CSS do modo jogador e lógica de login); validar no staging/celular.

## [v2.10.0] — 2026-12-09
### Escopo
**Fase D (parte 1) — vitrines padronizadas com URL por item.** Deuses, NPCs Importantes, Bestiário, Raças, Classes e Subclasses deixam de usar seletor: carregam a **lista completa** numa grade de cartões iguais, com busca e chips de grupo; clicar abre o detalhe no lugar e a URL passa a apontar para o item (`/mundo/deuses/<id>`, `/manual/racas/<id>`…), com "Copiar link" e anterior/próximo. A busca Ctrl+K passa a encontrar NPCs, criaturas, deuses, raças, classes e subclasses. Sem mudança no banco. **MINOR**.

### Adicionado
- `js/core/vitrine.js`: componente `renderVitrine(container, cfg)` — cabeçalho, busca (nome + campo `busca` extra, ex.: itens dropados), chips de grupo (derivados ou explícitos), grade `auto-fill` com cartão padrão (imagem 3:4 ou 1:1 em `object-fit: cover` com foco no topo, selo, nome, até 3 atributos), detalhe padronizado (← Voltar, Copiar link, anterior/próximo, imagem ampliável, selos, atributos em `kz-stat`) e helpers para as seções específicas: `secaoTexto` (Ler mais), `caixaDestaque` (tons amber/red/sky/emerald/purple), `etiquetas`, `statHtml`. Sincroniza a URL via `window.definirParametroDaRota`.
- Rotas com **parâmetro**: `rotas.js` ganha `param: 'id'`, `resolverPath()` e `pathDaRota()`; `navegar()` aceita `{ params }`, repassa ao `render(mod, target, params)` e o `popstate`/rota inicial resolvem `/…/<id>`. `window.definirParametroDaRota`, `window.linkDaRotaAtual`, `window.copiarLinkDaRota`.
- Busca Ctrl+K: fontes para NPCs e criaturas (cache), deuses (carregados na 1ª busca), raças, classes e subclasses (caches do login) — cada resultado abre a vitrine já no item.
- Dash Mestre → Ensinar Habilidades: filtro já vem na classe do alvo (ajuste pedido na rodada anterior, publicado aqui).

### Alterado
- `osDeuses.js`, `npcsGeral.js`, `bestiario.js`, `racas.js`, `classes.js`, `subclasses.js` reescritos sobre a vitrine (−60% de HTML duplicado; sem `window.*Compendio`). Subclasses agora lista **todas**, agrupadas pela classe-mãe. Bestiário: chips por faixa de nível e busca por item dropado no mesmo campo. Cada módulo guarda o cache da leitura durante a sessão.
- `style.css`: componentes `kz-vitrine*`, `kz-cartao*`, `kz-detalhe*`, `kz-stat`, `kz-secao`, `kz-destaque-caixa`, `kz-etiqueta`, `kz-drop` (tokens do tema); neutralização do estilo genérico de `.tab-content h2/h3` dentro da vitrine.

### Arquivos tocados
- js/core/vitrine.js (novo), js/core/rotas.js, js/main.js, js/oMundo/osDeuses.js, js/oMundo/npcsGeral.js, js/oMundo/bestiario.js, js/manualRegras/racas.js, js/manualRegras/classes.js, js/manualRegras/subclasses.js, js/aoMestre/comandosDashMestre.js, style.css, AGENTS.md, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local com 10 raças fictícias: grade com selos/atributos e chips Todos/Feérico/Fera/Humanoide/Infernal, contador "10 de 10"; clicar abre o detalhe (2/10, Copiar link, setas), caixa de destaque e seções com "Ler mais"; OK nos temas claro e escuro.

## [v2.9.0] — 2026-12-09
### Escopo
**Fase C da reestruturação — tema novo + modo claro/escuro.** Paleta "grimório" (60% carvão `#141210` · 30% madeira `#26211D` · 10% ouro `#D4AF37` · texto pergaminho `#EAE0D5`) no escuro e "pergaminho" (`#F3EADA` / `#FFFBF3` / ouro escuro `#8A6D1D` / texto `#2A2218`) no claro, aplicadas ao site inteiro **sem reescrever os 78 módulos**. Botão de tema no topo e na tela de login; preferência salva. Sem mudança no banco. **MINOR**.

### Adicionado
- **Tokens de tema** no topo do `style.css`: `html[data-tema="escuro"|"claro"]` definem `--c-slate-50…950`, `--c-amber-50…950`, `--c-white`, `--c-on-accent` e os tons 300/400/500 de 14 cores de estado (emerald, sky, red, purple…) em formato `R G B`. No claro a escala slate é invertida (950 = fundo claro, 200 = texto escuro) e as cores de estado são escurecidas para contraste.
- `index.html`: `tailwind.config` inline aponta `slate`, `amber`, `white` e as cores de estado para `rgb(var(--c-…) / <alpha-value>)` — assim `bg-slate-900/50`, `text-amber-400`, `border-slate-700`… em qualquer módulo seguem o tema, inclusive com opacidade. Script no `<head>` aplica `data-tema` antes da pintura (sem piscar).
- Botão **tema** (`#kz-btn-tema` no topo, `#kz-btn-tema-login` no login) — `definirTema()`/`temaAtual()` em `navegacao.js`, evento `kz:tema`, chave `kz-tema`.
- Regras de apoio ao claro: `text-white` sobre fundos saturados (botões) continua branco; `.text-black` vira `--c-on-accent`; fundos arbitrários `bg-[#020617]`, `bg-[#0a0f18]`, `from-[#0a0f18]` mapeados aos tokens.

### Alterado
- `style.css`: 540 ocorrências de hex/rgba da paleta antiga (`#0f172a`, `#1e293b`, `#334155`, `#f59e0b`, `rgba(15,23,42,…)`…) substituídas por `rgb(var(--c-…))` / `rgb(var(--c-…) / a)`. Variáveis legadas (`--fundo`, `--destaque-principal`…) e `--kz-*` agora derivam dos tokens.
- Placeholders `placehold.co` (27 arquivos) com as cores da nova paleta.
- `body`/`#auth-view` usam `bg-slate-950` em vez de `bg-[#020617]`.

### Arquivos tocados
- style.css, index.html, js/core/navegacao.js, js/main.js, 25 módulos em js/** (só placeholders), AGENTS.md, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local: login e Dash Mestre no escuro com carvão/ouro; alternar para claro → Compêndio de Entidades e Economia & Rep. legíveis (pergaminho, ouro escuro, Mestre em vermelho), botão do tema troca sol/lua; console sem erros.

## [v2.8.0] — 2026-12-09
### Escopo
**Fase B da reestruturação — navegação nova.** Sai o trio "nav superior com 7 botões + coluna do personagem (256 px) + sub-menu (192 px)". Entra uma **sidebar única** com seções em sanfona (Início, O Mundo, Manual e Regras, Minha Ficha, Ao Jogador, Ao Mestre, Painel Admin, Novidades), recolhível para um trilho de ícones; o painel do personagem (foto, HP/MP, Hub/chat, dados, sessão) vira uma **gaveta à direita** (aberta por padrão nas telas da ficha, recolhida nas demais); **busca Ctrl+K** para ir a qualquer tela; **breadcrumb** no topo. Dash Mestre: Ensinar Habilidades já filtra pela classe do alvo. Sem mudança no banco. **MINOR**.

### Adicionado
- `js/core/navegacao.js`: monta a sidebar a partir de `rotas.js`/`MENUS` só com o que o papel pode abrir; seções abertas, sidebar recolhida e preferência da gaveta (`auto`/`aberta`/`fechada`) ficam em `localStorage`; marca a rota ativa, abre a seção dela e atualiza o breadcrumb; botão do personagem no topo (nome + foto) abre/fecha a gaveta. Em telas < 1024 px a sidebar vira menu hambúrguer sobreposto; < 1280 px a gaveta sobrepõe o conteúdo (com fundo escurecido e Esc para fechar).
- `js/core/paleta.js`: paleta **Ctrl+K** (ou botão Buscar). Busca por nome, grupo e caminho ignorando acentos; ↑↓ Enter Esc; respeita papel. `registrarFonte()` deixa a fase D acrescentar NPCs, itens etc.
- `index.html`: topo novo (`.kz-topbar`: marca → breadcrumb → busca → relógio do mundo → personagem → modo jogador → sair), `#kz-sidebar`, `#kz-backdrop`, `#kz-paleta`; `#main-sidebar` movido para a direita como `.kz-gaveta` com botão de recolher.
- `style.css`: componentes `kz-*` com **variáveis `--kz-*`** (fundo, superfícies, bordas, texto, acento, Mestre, Admin) — a fase C troca o tema redefinindo essas variáveis. Seções Mestre/Admin com acento vermelho/roxo.
- **Dash Mestre → Ensinar Habilidades**: ao escolher o Foco Divino, o filtro de classe já vem na classe do personagem (pode ser alterado à mão; reaplica só quando o alvo muda).

### Alterado
- `main.js`: `sincronizarMenu` delega a `marcarRotaAtiva`; `aplicarLayout` usa classes `kz-layout-*` (a sidebar fica visível também no Início — antes sumia e só o topo navegava); `setMasterContext`/`openFichaPersonagemMenu` continuam como atalhos de compatibilidade; removida a manipulação dos botões `.master-nav-btn`.
- `#sub-menu-bar` deixa de existir (regras CSS antigas mantidas inertes).

### Arquivos tocados
- js/core/navegacao.js (novo), js/core/paleta.js (novo), js/main.js, js/aoMestre/comandosDashMestre.js, index.html, style.css, AGENTS.md, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local (papel admin simulado): sidebar com 6 seções e 62 itens, item ativo e breadcrumb "O Mundo › Os Deuses" em `/mundo/deuses`; menu hambúrguer e fundo escurecido em 1000 px; Ctrl+K com "cad" lista Cad. Itens/Monstros/NPCs/Sets com acento de Mestre; gaveta abre sobreposta à direita com o painel do personagem completo. Console sem erros.

## [v2.7.0] — 2026-12-09
### Escopo
**Fase A da reestruturação**: cada tela ganha **URL real** (History API) e os módulos passam a ser **carregados sob demanda**. O site continua um único `index.html` (o chat/Hub, o personagem ativo e os caches não recarregam entre telas), mas agora `/mundo/deuses`, `/ficha/mochila`, `/mestre/dash`… abrem direto, o voltar/avançar do navegador funciona e o boot baixa só o núcleo (antes: 56 módulos, ~1,8 MB de JS, importados de uma vez). Sem mudança no banco. **MINOR**.

### Adicionado
- `js/core/rotas.js`: tabela única de rotas — id (o antigo `tabId`), caminho, grupo de menu, papel exigido (`todos` / `mestre` / `admin`), `precisaPersonagem`, módulo (`import()` dinâmico) e `render`. `MENUS` lista as telas por grupo; `MASTER_ARCHITECTURE`/`FICHA_TABS` do `main.js` passam a derivar daqui. Tela nova = uma linha.
- Roteador no `main.js`: `navegar()` (exposto como `window.showTab` e `window.navegarPara`) troca a URL (`pushState`/`replaceState`), sincroniza menu superior + lateral, aplica layout (Início sem barras; mapa sem padding), mostra "Carregando…" na primeira visita, importa o módulo, chama `aoCarregar` (liga os listeners de mochila/constelação/oficina/extração) e renderiza; `popstate` reabre a rota da URL; `document.title` por tela.
- **Guarda de acesso por rota**: digitar `/admin/backoffice` sem ser admin (ou `/mestre/dash` sem ser mestre) é barrado com aviso e a URL volta para a tela anterior. O menu lateral também só lista o que o papel pode abrir.
- `index.html`: `<base href="/">` e assets com caminho absoluto — imagens, áudios e módulos resolvem da raiz em qualquer rota (`/mundo/deuses` não quebra `imagens/...`).
- Login Google volta sempre para a raiz (única URL que precisa estar na lista do Supabase) e a rota pedida antes do login fica em `sessionStorage` (`kz-rota-pos-login`); após autenticar o site navega até ela.
- Rota inicial: destino pós-login → atalho `?grimorio` → URL atual → última tela visitada → Início.

### Alterado
- Trocar de personagem re-renderiza a aba da ficha atual pela rota (`rerenderizarRotaAtual`) em vez de uma cadeia de `if` por aba.
- `window.renderMapTab`, `window.checkAndDiscoverCities` e `window.renderFichaEditor` viraram proxies que importam o módulo na primeira chamada.
- Removida a chamada inútil `renderSlotsEquipamento()` no boot.

### Arquivos tocados
- js/core/rotas.js (novo), js/main.js, js/core/auth-compat.js, index.html, AGENTS.md, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local: boot sem erros no console baixando só `main.js` + `core/*` + `rotas.js`; `showTab('os-deuses')` → URL `/mundo/deuses`, título "Os Deuses · Imperiall World", menu "O Mundo" com item ativo e `osDeuses.js` baixado só nesse momento; `racas` → `/manual/racas`; `backoffice` como jogador → alerta "exclusiva do administrador" e URL preservada; `mochila` sem personagem → aviso; `inicio` → `/` com barras ocultas.

## [v2.6.0] — 2026-12-09
### Escopo
Dash Mestre: moedas corrigidas (cada moeda isolada, quantidade livre), Injetor de Itens com os itens certos e suas imagens, e Painel da Sessão sem exigir alvo, com cartões grandes e **modo Projetar** (tela cheia) para a sala de aula. Sem mudança no banco. **MINOR**.

### Corrigido
- **Economia & Rep. — moedas**: `COINS.GOLD/SILVER/BRONZE` são objetos `{id, val, name}` e eram usados direto como chave → `mochila.[object Object]`. Qualquer +10 somava num campo fantasma único e as três moedas exibiam o mesmo valor; Orbes usava `COINS.ORB` (inexistente → `mochila.undefined`). Agora usa `.id` e `CURRENCY_ID`. A tela avisa quando a ficha tem saldos fantasmas e oferece **Limpar**.
- **Injetor de Itens — imagens**: carregava `rpg_itensCraftados` (receitas: sem imagem, `itemId` apontando para o item real) e não carregava `rpg_itensMochila`. Além do ícone de upload, injetaria o id de uma receita na mochila. Passa a carregar `rpg_itensCadastrados` + `rpg_itensMochila` (mesmas coleções da Mochila do jogador), com origem/rank no cartão e fallback de imagem.
- **Painel da Sessão** não depende mais do "Foco Divino (Alvo)": a trava por alvo vale só para as outras abas (`ABAS_SEM_ALVO`).

### Adicionado
- **Bolsa de Moedas**: campo de quantidade por moeda (Ouro, Prata, Cobre, Orbes) com botões **−/+**; confirma antes de zerar um saldo insuficiente; reflete na hora.
- **Painel da Sessão para projeção**: cartões maiores (foto 96 px, nome 2xl, valores 3xl), **nível**, **HP/MP com máximo real e barra** (mesma calculadora da ficha: raça + classe + itens + constelação) e ATK/DEF/EVA finais; botão **Projetar** (Fullscreen API) com CSS `:fullscreen` que amplia ainda mais (valores 3rem, grade auto-fill 420 px). Selecionar um cartão não re-renderiza os demais.

### Arquivos tocados
- js/aoMestre/comandosDashMestre.js, style.css, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Conferido por leitura que Painel de Ficha (`imageUrls[imagemPrincipal]`), Mochila e Itens Equipados (`imagemUrl` do cache `rpg_itensCadastrados` + `rpg_itensMochila`) usam os campos certos — o problema era só no Dash Mestre.

## [v2.5.0] — 2026-12-08
### Escopo
Modo jogador (celular): rodada de UI/UX nas abas Início, Painel de Ficha, Mochila, Constelação, Oficina de Criação, Extração e Mapa Mundi; correção do "bloco escuro" que aparecia no fim de todas as abas; constelação arrastável por toque. Sem mudança no banco. **MINOR**.

### Corrigido
- **Bloco escuro no fim de todas as abas**: era o container da aba Mapa Mundi (`#map-player-container`). A regra `body.modo-jogador #mapa-movimento-content { display:flex }` não tinha condição e, por usar id, vencia a classe `.hidden`, então a aba do mapa (vazia) ficava sempre visível abaixo do conteúdo. Agora só vale com a aba ativa (`style.css`).
- **Mapa Mundi "não abria"**: o Leaflet media o container ainda com altura 0 (aba saindo de `display:none`) e ficava em branco. `js/tabs/mapa.js` re-mede (`invalidateSize` + `fitBounds`) após o layout e com `ResizeObserver`; a mensagem sem sessão explica, no celular, que o seletor de sessão fica na aba Início; listener da sessão não acumula mais ao reabrir.
- **Galeria de aparências** (site e celular): a estrela "principal" tinha 28 px num slot de 56 px e continuava clicável invisível — no toque, metade do slot vazio virava "definir como principal" em vez de "adicionar imagem". Agora só existe em slots com imagem, é menor (20 px) e fica sempre visível em telas sem hover (`style.css`, `js/tabs/painelFichas.js`).
- **Constelação — "riscos" soltos**: no zoom 1 o desenho de 800 px mostrava só o miolo num celular, sobrando linhas de conexão sem os nós. Agora enquadra o desenho inteiro ao abrir (e ao girar a tela) até o usuário mexer na câmera.

### Adicionado
- **Início**: barras ganham rótulo com nome completo no celular — *Vida (HP)*, *Mana (MP)*, *Fome* — e a barra de fome passa a exibir o valor (`index.html`, `js/main.js` grava `#hdr-fome-text`). Desktop fica como antes.
- **Constelação**: arraste por toque/caneta/mouse e **pinça para zoom** (Pointer Events, `touch-action: none`); roda do mouse dá zoom; toque num nó bloqueado/desbloqueado mostra a dica (não há hover no celular); dica não sai da área do desenho.

### Alterado
- **Painel de Ficha**: quadradinhos da galeria em grade fluida (`repeat(auto-fill, minmax(52px,1fr))`, 1:1), ocupando a largura do módulo pai em vez de 56 px fixos; no celular a imagem principal fica acima da grade, que não rola mais internamente.
- **Mochila (celular)**: busca na largura toda; "Ordem" = rótulo + select na mesma linha sem quebrar; filtros em linhas que quebram; contador de peso compacto.
- **Oficina de Criação e Extração (celular)**: blocos em coluna (filtros → grade → bancada/painel de detalhes), cada um na largura toda; receitas em 1 coluna, itens de extração em 3; abas de profissão quebram linha.

### Arquivos tocados
- index.html, style.css, js/main.js, js/tabs/painelFichas.js, js/tabs/constelacao.js, js/tabs/mapa.js, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local (view forçada, sem login): `#mapa-movimento-content` fica `display:none` nas outras abas; galeria com 26 slots a 64 px cada preenchendo a largura, estrela só nos slots com imagem; barras Vida/Mana/Fome com valores no modo jogador e inalteradas no desktop.

## [v2.4.0] — 2026-12-06
### Escopo
Grimório do Mestre: **importar e exportar campanhas por texto** (formato "Markdown Grimório" ou JSON), com manual pronto para colar em uma IA e atalho `?grimorio=importar` que abre direto a janela de importação. Permite escrever a campanha fora do site (ex.: IA no celular) e trazê-la pronta, com vínculos resolvidos pelos nomes do cadastro. Sem mudança no banco. **MINOR**.

### Adicionado
- `js/aoMestre/grimorioFormato.js` (novo, funções puras): `parsearGrimorio` (Markdown/JSON → campanha, com erros por linha, avisos, resumo e resolução de vínculos por nome ignorando acentos/maiúsculas), `gerarMarkdown` (campanha → texto) e `gerarManual` (instruções + lista de nomes do mundo).
- Botão **Importar** (estante): cola texto ou escolhe arquivo `.md/.txt/.json` → **Pré-visualizar** (erros/avisos/resumo com capítulos e cenas) → **Importar campanha** (criar nova ou **substituir** uma existente) → mensagem de sucesso e **Abrir campanha**. Ids fixos (`gr-importar-texto`, `gr-importar-modo`, `gr-importar-previa`, `gr-importar-confirmar`, `gr-importar-resultado`, `gr-importar-sucesso`) para automação.
- Botão **Exportar** (sumário): gera o Markdown da campanha atual com os nomes atuais dos vínculos; copiar ou baixar `.md`. Ida e volta testada (exportar → editar → importar substituindo).
- Botão **Manual para IA** (topo): texto completo com regras do formato, passo a passo no site e lista de NPCs/monstros/personagens/locais/dungeons/itens cadastrados; copiar ou baixar.
- `docs/grimorio-formato.md`: versão pública do manual (sem a lista de nomes).
- Atalho `?grimorio=importar`: após o login abre Ao Mestre → Criar Histórias com o modal de importação; sobrevive ao redirect do Google via `sessionStorage` (`js/main.js`).

### Arquivos tocados
- js/aoMestre/grimorioFormato.js, js/aoMestre/criarHistorias.js, js/main.js, style.css, docs/grimorio-formato.md, AGENTS.md, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local: atalho abre o modal; texto com cercas ```, tipo desconhecido, monstro inexistente e `leva a` sem alvo → 3 avisos e importação liberada; campanha criada com 2 capítulos/5 cenas/2 ligações/6 vínculos; exportar gera Markdown fiel; reimportar em modo Substituir atualiza a sinopse; manual lista os nomes do cadastro.

## [v2.3.1] — 2026-12-06
### Escopo
Estante do Grimório: cartões apareciam **esmagados** (só a lombada) quando o mestre tinha muitas campanhas; listagem refeita. **PATCH**.

### Corrigido
- `style.css`: a estante é uma coluna flex de altura fixa e os cartões encolhiam para caber (`flex-shrink`). Agora `flex-shrink: 0` nos cartões e também nos itens do sumário, da lista de vínculos e nos vazios, que tinham o mesmo risco.

### Alterado
- Estante ordenada por **última edição** (depois por nome); cartão com nome em até 2 linhas, contagem de capítulos/cenas, ícone de pública e data curta.
- **Busca** por nome quando há mais de 5 campanhas (mantém o foco enquanto digita); contador no título.
- Admin vê as campanhas agrupadas em **Minhas** e **De outros mestres**.
- Caixa de texto das cenas começa com 2 linhas em vez de 3 (menos espaço vazio em cenas curtas).

### Arquivos tocados
- js/aoMestre/criarHistorias.js, style.css, CHANGELOG.md, changelog.json
## [v2.3.0] — 2026-12-06
### Escopo
Grimório do Mestre, fase 3: **arrastar para reordenar** cenas e capítulos (mouse e toque) e **chips clicáveis** que abrem uma ficha resumida do NPC, monstro, personagem, item, local ou dungeon vinculado. **MINOR**.

### Adicionado
- Alça de arraste (⋮ + número) em cada cena da página e no número de cada capítulo do sumário; a lista rola sozinha perto das bordas; a nova ordem é salva ao soltar. Implementado com *pointer events* (`touch-action: none`), então funciona no celular. Os botões ↑↓ continuam existindo.
- Clicar num chip de vínculo (na edição, no modo leitura ou na leitura da Comunidade) abre um modal com imagem, nome, atributos (nível/HP/MP/ATK/DEF/EVA, tipo de ser, raridade…) e textos cadastrados (descrição, história, características, curiosidades). Se o registro foi excluído do cadastro, avisa em vez de quebrar.

### Arquivos tocados
- js/aoMestre/criarHistorias.js, style.css, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local: arrastar cena 2 acima da 1 e capítulo 2 acima do 1 (pointerType `touch`), sumário e página atualizados e 2 gravações; clique no chip abre a ficha; clique pós-arraste não dispara ação.

## [v2.2.0] — 2026-12-06
### Escopo
**Criar Histórias virou o "Grimório do Mestre"**: a tela de mural com post-its arrastáveis e linhas SVG deu lugar a um layout de **livro** (estante → sumário → página), com texto corrido, salvamento automático e vínculos com NPCs, monstros, personagens, itens, locais e dungeons. Mesma tabela `historias_mestre`, sem migration: campanhas antigas abrem como estão. **MINOR**.

### Adicionado
- **Estante**: campanhas como livros (cor de capa, nº de capítulos/cenas, selo de pública). Nova campanha em modal (nome, sinopse, cor) em vez de `prompt()`.
- **Sumário**: capítulos numerados com as cenas do capítulo aberto; clicar numa cena rola até ela. Botões para criar, reordenar (↑↓) e excluir capítulos; nome/sinopse/cor/visibilidade da campanha editáveis ali mesmo.
- **Página**: cenas em fluxo vertical, largura de leitura, fonte serifada 15–16 px, caixa de texto que cresce com o conteúdo (sem limite de 300 px nem título cortado). Tipos de cena: **Cena, Diálogo, Encontro, Local, Pista** (Diálogo mostra o retrato/nome do NPC vinculado). Reordenar e excluir por botões.
- **Modo leitura** ("Ler"): esconde controles e mostra o capítulo como texto, com capitular e falas destacadas — útil na mesa.
- **Vincular**: popover com busca e abas **NPCs · Bestiário · Personagens · Itens · Locais · Dungeons** (lê os caches/tabelas já existentes); vários vínculos por cena, exibidos como chips com imagem.
- **Ligações como texto**: em vez de linhas no canvas, cada cena mostra "→ leva a: Cena X" (clicável) e "vem de: …"; cria-se por um seletor com as cenas do capítulo.
- **Comunidade**: cards com capa, sinopse/prévia e botões **Ler** (livro inteiro em modal, sem copiar) e **Copiar** (usa `getDoc` do id em vez de baixar a tabela toda).
- **Salvamento automático** com debounce (~0,8 s) + ao sair do campo + `beforeunload`; indicador "Salvando… / Salvo às HH:MM / Erro". Carrega ao abrir a aba (sem botão "Sincronizar").

### Alterado
- `vinculos` ganhou `lista: [{tipo,id,nome}]`; `vinculos.npc`/`monstro` continuam sendo gravados (1º de cada) por compatibilidade. `posicao` das notas antigas é preservada, mas não é mais usada. Novos campos opcionais no documento: `cor`, `sinopse`, `atualizadoEm`.
- `window.criarHistorias` mantém os nomes antigos (`sincronizar`, `novaCampanha`, `selecionarCampanha`, `novoCapitulo`, `adicionarNota`, `atualizarNota`, `apagarNota`, `abrirFocoNota`, `alternarVisibilidadeCampanha`, `mostrarWorkspace`, `abrirComunidade`, `duplicarCampanhaComunidade`) e ganha os novos; o HTML gerado usa `data-acao` com delegação de eventos.
- CSS: removidos `.mural-note-card`, `#mural-canvas-container`, `#mural-svg-connections` e `flowLineDash`; adicionado o bloco `gr-*` (BEM), com variante para telas ≤ 900 px.

### Arquivos tocados
- js/aoMestre/criarHistorias.js, style.css, CHANGELOG.md, changelog.json

### Verificado
- `tools\check_all.ps1` verde. Harness local com Firebase falso: abrir campanha legada (posicao/npc/monstro), digitar (1 gravação após o debounce), vincular monstro + local, criar ligação pelo seletor, nova cena com foco no título, nova campanha pelo modal, modo leitura, Comunidade → Ler, layout a 390 px.

## [v2.1.3] — 2026-12-06
### Escopo
O site **não entra mais sozinho no modo jogador** no celular: por padrão abre sempre a versão completa (desktop), em qualquer aparelho; o modo jogador só liga quando a pessoa clica em **Modo jogador** (ou usa `?modo=jogador`). **PATCH**.

### Alterado
- `js/mobile/modoJogador.js`: removida a ativação automática por largura de tela (≤ 820 px). A preferência salva (`kz-modo-jogador = celular`) continua valendo para quem já escolheu; o ícone de monitor no cabeçalho do modo jogador volta ao site completo e grava a escolha.

### Arquivos tocados
- js/mobile/modoJogador.js, CHANGELOG.md, changelog.json
## [v2.1.2] — 2026-12-04
### Escopo
Modo jogador (celular): **Mochila** com cartões do dobro do tamanho, nome do item visível e ações por toque. Só CSS escopado em `body.modo-jogador`; o site de desktop não muda. **PATCH**.

### Corrigido
- Mochila no celular: grade passou de 3 para **2 cartões por linha** (imagem ~165 px), área de rolagem própria de até 72 % da tela, **nome do item** sob cada cartão (até 2 linhas), botões **Usar / Enviar / Jogar fora** sempre visíveis (no desktop eles só aparecem no hover, que não existe no toque), rank e quantidade maiores. Filtros de categoria quebram linha em vez de rolar para o lado.

### Arquivos tocados
- style.css, CHANGELOG.md, changelog.json

### Verificado
- Simulação em 390×844 com 8 itens de exemplo (mesmo markup de `js/tabs/mochila.js`): 2 por linha, nomes legíveis, ações e quantidade sem sobreposição, rolagem interna.
## [v2.1.1] — 2026-12-03
### Escopo
Ajustes de layout do **modo jogador** a partir do teste no celular, e névoa do Mapa Mundi muito mais leve. **PATCH**.

### Corrigido
- **Painel de Ficha**: Nome + Jogador numa linha, Raça + Classe na seguinte, botões Voltar/Salvar ocupando a largura;
  **Atributos base** (ATK/DEF/EVA) sempre os 3 lado a lado — a regra genérica anterior casava `sm:grid-cols-3`
  e forçava 2 colunas, deixando um atributo sozinho embaixo. Só grades sem prefixo de breakpoint são ajustadas agora.
- **Habilidades, Mochila, Itens Equipados e Constelação**: as duas colunas do desktop (grade à esquerda, painel
  de detalhes à direita) viram blocos empilhados; grade de itens/habilidades com 3 por linha, cartões grandes e
  rolagem própria (56 % da tela); ao tocar num item/habilidade/slot a página rola até o painel de detalhes.
  Constelação: desenho em destaque (62 % da altura) e informações embaixo.
- **Mapa Mundi**: cabeçalho enxuto, mapa ocupando a altura disponível, legenda discreta no canto inferior,
  controles de zoom maiores para o dedo.

### Alterado
- `js/tabs/mapa.js`: a névoa de guerra passou a ser **um único polígono com furos** nos hexágonos revelados, em vez
  de um polígono por hexágono escondido (com `R = 10` eram ~12 mil camadas Leaflet redesenhadas a cada arraste).
  Mesmo visual, no desktop também.

### Arquivos tocados
- style.css, js/mobile/modoJogador.js, js/tabs/mapa.js, CHANGELOG.md, changelog.json

### Verificado
- `tools/check_all.ps1` verde. Layout conferido pelo código das abas (templates em js/tabs/*); validação visual
  final depende do teste no celular com sessão.

## [v2.1.0] — 2026-12-03
### Escopo
**Modo jogador (celular)**: uma visão só com a ficha do personagem logado, para jogar pelo telefone sem o site
inteiro. É um shell sobre a mesma página (`body.modo-jogador`), sem duplicar lógica; o desktop não muda. **MINOR**.

### Adicionado
- `js/mobile/modoJogador.js`: cabeçalho compacto (Imperiall · personagem · botões *site completo* e *sair*),
  conteúdo da aba em tela cheia com rolagem, e **barra inferior rolável para o lado** com *Início* + todas as abas de
  "Ao Jogador → Ficha de personagem" (Painel de Ficha, Minhas Habilidades, Mochila, Itens Equipados, Status Base,
  Constelação, Oficina de Criação, Extração e Reciclagem, Diário de Coleção, Arma Espiritual, Meus Pets, Império,
  Comércio Local, Mapa Mundi). A aba **Início** é a coluna lateral do site (personagem ativo, retrato, ATK/DEF/EVA,
  HP/MP/fome, Hub com chat/dados/sussurros, rolagem de dados, sessão) + o **Horário mundial**, que no desktop fica na
  barra superior.
- Botão **"Modo jogador"** na barra superior (só aparece logado). Em telas até 820 px o modo abre sozinho na 1ª vez;
  a escolha fica em `localStorage` (`kz-modo-jogador`), e o botão de monitor no cabeçalho volta ao site completo.
  `?modo=jogador` / `?modo=site` na URL também forçam.
- `style.css`: regras escopadas em `body.modo-jogador` (grades de 3–6 colunas viram 2–3, imagens/tabelas não
  estouram a largura, títulos menores, barra inferior com área segura do iPhone).

### Removido (só no celular)
- **Arena de Combate** não entra na barra: o módulo é 100 % mouse (arrasto por `mousedown/mousemove`, alvo de área
  por *hover*, menu de ações por botão direito, painéis em 3 colunas). Continua normal no desktop.

### Arquivos tocados
- js/mobile/modoJogador.js, js/main.js, index.html, style.css, CHANGELOG.md, changelog.json

### Verificado
- `tools/check_all.ps1` verde. Shell conferido num iframe de 390×844 (sem sessão): cabeçalho, Início com a coluna
  lateral rolável, barra inferior com 15 abas rolando para o lado, zero erros de console.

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
