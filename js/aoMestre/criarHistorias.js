import { db } from '../core/firebase.js';
import { collection, getDocs, getDoc, doc, setDoc, deleteDoc, serverTimestamp, query, where } from '../core/firebase.js';
import { globalState } from '../core/state.js';
import { escapeHTML } from '../core/utils.js';
import { parsearGrimorio, gerarMarkdown, gerarManual } from './grimorioFormato.js';

// Grimório do Mestre — "Criar Histórias" em formato de livro.
// Dados continuam em historias_mestre (1 documento por campanha):
//   { idMestre, nomeCampanha, isPublic, cor?, sinopse?, dataCriacao, atualizadoEm?,
//     capitulos: [{ idCapitulo, titulo, notas: [{ idNota, tipo, titulo, conteudo, posicao?, vinculos }], conexoes: [{ idConexao, origem, destino }] }] }
// `posicao` (do antigo mural) é preservada mas não é mais usada; a ordem do array é a ordem de leitura.
// `vinculos` mantém npc/monstro (1º de cada) por compatibilidade e ganha `lista: [{ tipo, id, nome }]`.

const COLLECTION_HISTORIAS = 'historias_mestre';
const ATRASO_SALVAR_MS = 800;

const TIPOS = {
    'post-it': { rotulo: 'Cena', icone: 'fa-feather-alt', classe: 'gr-cena--cena' },
    'dialogo': { rotulo: 'Diálogo', icone: 'fa-comment-alt', classe: 'gr-cena--dialogo' },
    'encontro': { rotulo: 'Encontro', icone: 'fa-skull', classe: 'gr-cena--encontro' },
    'local': { rotulo: 'Local', icone: 'fa-map-marker-alt', classe: 'gr-cena--local' },
    'pista': { rotulo: 'Pista', icone: 'fa-search', classe: 'gr-cena--pista' }
};
const CORES_CAPA = ['#f59e0b', '#38bdf8', '#34d399', '#a78bfa', '#f87171', '#f472b6', '#94a3b8'];

const VINCULOS = {
    npc: { rotulo: 'NPCs', icone: 'fa-user', fonte: () => valoresMapa(globalState.cache.npcs), nome: n => n.nome, img: n => n.imageUrls?.imagem1 },
    monstro: { rotulo: 'Bestiário', icone: 'fa-dragon', fonte: () => valoresMapa(globalState.cache.mobs), nome: m => m.nome, img: m => m.imageUrls?.imagem1 },
    personagem: { rotulo: 'Personagens', icone: 'fa-user-shield', fonte: () => valoresMapa(globalState.cache.players), nome: p => p.nome },
    item: { rotulo: 'Itens', icone: 'fa-gem', fonte: () => valoresMapa(globalState.cache.allItems), nome: i => i.nome, img: i => i.imagemUrl },
    local: { rotulo: 'Locais', icone: 'fa-map-marker-alt', fonte: () => carregarTabela('rpg_locations'), nome: l => l.name || l.nome },
    dungeon: { rotulo: 'Dungeons', icone: 'fa-dungeon', fonte: () => carregarTabela('rpg_dungeons'), nome: d => d.nome || d.name }
};

const historiasState = {
    carregado: false,
    carregando: false,
    campanhas: [],
    idCampanhaAtiva: null,
    idCapituloAtivo: null,
    modoLeitura: false,
    timers: new Map(),
    pendentes: new Map(),
    tabelas: {},
    vinculo: { idNota: null, tipo: 'npc', busca: '' }
};

// ---------------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------------
function valoresMapa(mapa) {
    return mapa instanceof Map ? Array.from(mapa.values()) : [];
}

async function carregarTabela(nome) {
    if (historiasState.tabelas[nome]) return historiasState.tabelas[nome];
    try {
        const snap = await getDocs(query(collection(db, nome)));
        historiasState.tabelas[nome] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
        console.error('[Histórias] Falha ao carregar ' + nome, e);
        historiasState.tabelas[nome] = [];
    }
    return historiasState.tabelas[nome];
}

function novoId(prefixo) {
    return `${prefixo}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function uidAtual() {
    return globalState.userId || (globalState.currentUser && globalState.currentUser.uid) || null;
}

function ehAdmin() {
    return !!(globalState.isAdmin || globalState.userRole === 'admin');
}

function campAtiva() {
    return historiasState.campanhas.find(c => c.id === historiasState.idCampanhaAtiva) || null;
}

function capAtivo() {
    const camp = campAtiva();
    if (!camp) return null;
    return (camp.capitulos || []).find(c => c.idCapitulo === historiasState.idCapituloAtivo) || null;
}

function normalizarCampanha(camp) {
    if (!Array.isArray(camp.capitulos)) camp.capitulos = [];
    camp.capitulos.forEach(cap => {
        if (!Array.isArray(cap.notas)) cap.notas = [];
        if (!Array.isArray(cap.conexoes)) cap.conexoes = [];
        cap.notas.forEach(n => {
            if (!TIPOS[n.tipo]) n.tipo = 'post-it';
            if (!n.vinculos) n.vinculos = {};
            if (!Array.isArray(n.vinculos.lista)) {
                n.vinculos.lista = [];
                if (n.vinculos.npc) n.vinculos.lista.push({ tipo: 'npc', id: n.vinculos.npc, nome: nomeDoVinculo('npc', n.vinculos.npc) });
                if (n.vinculos.monstro) n.vinculos.lista.push({ tipo: 'monstro', id: n.vinculos.monstro, nome: nomeDoVinculo('monstro', n.vinculos.monstro) });
            }
        });
    });
    if (!camp.cor) camp.cor = CORES_CAPA[0];
    return camp;
}

function nomeDoVinculo(tipo, id) {
    const def = VINCULOS[tipo];
    if (!def) return '';
    const fonte = def.fonte();
    if (Array.isArray(fonte)) {
        const achado = fonte.find(x => x.id === id);
        if (achado) return def.nome(achado) || '';
    }
    return '';
}

function imagemDoVinculo(tipo, id) {
    const def = VINCULOS[tipo];
    if (!def || !def.img) return '';
    const fonte = def.fonte();
    if (!Array.isArray(fonte)) return '';
    const achado = fonte.find(x => x.id === id);
    return achado ? (def.img(achado) || '') : '';
}

function paragrafos(texto) {
    const partes = String(texto || '').split(/\n{2,}|\n/).map(p => p.trim()).filter(Boolean);
    if (!partes.length) return '<p class="gr-leitura__vazio">— sem texto —</p>';
    return partes.map(p => `<p>${escapeHTML(p)}</p>`).join('');
}

function dataFormatada(ts, curta = false) {
    try {
        const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : (ts ? new Date(ts) : null);
        if (!d || isNaN(d)) return '';
        if (curta) return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return ''; }
}

function tempoDe(ts) {
    try {
        const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : (ts ? new Date(ts) : null);
        return d && !isNaN(d) ? d.getTime() : 0;
    } catch { return 0; }
}

// Mais recentes primeiro; empate por nome.
function ordemEstante(a, b) {
    return (tempoDe(b.atualizadoEm || b.dataCriacao) - tempoDe(a.atualizadoEm || a.dataCriacao))
        || (a.nomeCampanha || '').localeCompare(b.nomeCampanha || '');
}

function corValida(cor) {
    return CORES_CAPA.includes(cor) ? cor : CORES_CAPA[0];
}

// ---------------------------------------------------------------------------------
// Salvamento (debounce + flush)
// ---------------------------------------------------------------------------------
function setStatus(texto, classe = '') {
    const el = document.getElementById('gr-status');
    if (!el) return;
    el.textContent = texto;
    el.className = 'gr-status ' + classe;
}

function agendarSalvar(camp, imediato = false) {
    if (!camp || !camp.id) return;
    historiasState.pendentes.set(camp.id, camp);
    setStatus('Salvando…', 'gr-status--pendente');
    clearTimeout(historiasState.timers.get(camp.id));
    if (imediato) return salvarPendentes();
    historiasState.timers.set(camp.id, setTimeout(salvarPendentes, ATRASO_SALVAR_MS));
}

async function salvarPendentes() {
    const lote = Array.from(historiasState.pendentes.values());
    historiasState.pendentes.clear();
    let erro = false;
    for (const camp of lote) {
        clearTimeout(historiasState.timers.get(camp.id));
        try {
            await setDoc(doc(db, COLLECTION_HISTORIAS, camp.id), {
                nomeCampanha: camp.nomeCampanha,
                sinopse: camp.sinopse || '',
                cor: corValida(camp.cor),
                isPublic: !!camp.isPublic,
                capitulos: camp.capitulos,
                atualizadoEm: serverTimestamp()
            }, { merge: true });
        } catch (e) {
            erro = true;
            console.error('[Histórias] Erro ao salvar campanha', camp.id, e);
            historiasState.pendentes.set(camp.id, camp);
        }
    }
    if (erro) setStatus('Erro ao salvar — tentando de novo…', 'gr-status--erro');
    else {
        const h = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        setStatus(`Salvo às ${h}`, 'gr-status--ok');
    }
}

window.addEventListener('beforeunload', () => {
    if (historiasState.pendentes.size) salvarPendentes();
});

// ---------------------------------------------------------------------------------
// Render principal
// ---------------------------------------------------------------------------------
export async function renderCriarHistoriasTab() {
    const container = document.getElementById('criar-historias-content');
    if (!container) return;

    container.innerHTML = `
        <div id="gr-root" class="gr fade-in">
            <header class="gr-topo">
                <div class="gr-topo__texto">
                    <h1 class="gr-topo__titulo"><i class="fas fa-book-open"></i> Grimório do Mestre</h1>
                    <p class="gr-topo__sub">Escreva suas campanhas como um livro: capítulos, cenas e diálogos ligados aos NPCs, monstros, locais e itens do mundo.</p>
                </div>
                <div class="gr-topo__acoes">
                    <span id="gr-status" class="gr-status"></span>
                    <button type="button" data-acao="abrir-manual" class="gr-link" title="Manual do formato de importação, com a lista de nomes do seu mundo, para colar em uma IA"><i class="fas fa-robot"></i> Manual para IA</button>
                    <button type="button" data-acao="ver-estante" class="gr-tab gr-tab--ativa">Minhas campanhas</button>
                    <button type="button" data-acao="ver-comunidade" class="gr-tab">Comunidade</button>
                </div>
            </header>

            <div id="gr-workspace" class="gr-corpo">
                <aside id="gr-estante" class="gr-estante custom-scroll"></aside>
                <aside id="gr-sumario" class="gr-sumario custom-scroll"></aside>
                <main id="gr-pagina" class="gr-pagina custom-scroll"></main>
            </div>

            <div id="gr-comunidade" class="gr-comunidade custom-scroll hidden"></div>
        </div>
    `;

    const root = document.getElementById('gr-root');
    root.addEventListener('click', tratarClique);
    root.addEventListener('input', tratarInput);
    root.addEventListener('change', tratarChange);
    root.addEventListener('pointerdown', tratarPointerDown);

    if (!historiasState.carregado) {
        await carregarCampanhas();
    }
    renderTudo();

    // Atalho ?grimorio=importar (abre o modal uma vez e limpa a URL)
    const params = new URLSearchParams(window.location.search);
    const atalho = params.get('grimorio') || sessionStorage.getItem('kz-grimorio');
    sessionStorage.removeItem('kz-grimorio');
    if (atalho === 'importar' && !historiasState.atalhoUsado) {
        historiasState.atalhoUsado = true;
        params.delete('grimorio');
        const resto = params.toString();
        history.replaceState(null, '', window.location.pathname + (resto ? '?' + resto : '') + window.location.hash);
        window.criarHistorias.abrirImportacao();
    }
}

function renderTudo() {
    renderEstante();
    renderSumario();
    renderPagina();
}

async function carregarCampanhas() {
    const uid = uidAtual();
    if (!uid) return;
    historiasState.carregando = true;
    renderEstante();
    try {
        const q = ehAdmin()
            ? query(collection(db, COLLECTION_HISTORIAS))
            : query(collection(db, COLLECTION_HISTORIAS), where('idMestre', '==', uid));
        const snap = await getDocs(q);
        historiasState.campanhas = snap.docs
            .map(d => normalizarCampanha({ id: d.id, ...d.data() }))
            .sort(ordemEstante);
        historiasState.carregado = true;
    } catch (e) {
        console.error('[Histórias] Erro ao carregar campanhas', e);
        setStatus('Não foi possível carregar suas campanhas.', 'gr-status--erro');
    } finally {
        historiasState.carregando = false;
    }
}

// --- Estante ---------------------------------------------------------------------
function renderEstante() {
    const el = document.getElementById('gr-estante');
    if (!el) return;

    if (historiasState.carregando) {
        el.innerHTML = `<div class="gr-vazio"><i class="fas fa-spinner fa-spin"></i> Abrindo o grimório…</div>`;
        return;
    }

    const uid = uidAtual();
    const termo = (historiasState.buscaEstante || '').trim().toLowerCase();
    const todas = historiasState.campanhas;
    const filtradas = termo ? todas.filter(c => (c.nomeCampanha || '').toLowerCase().includes(termo)) : todas;

    const card = c => {
        const ativa = c.id === historiasState.idCampanhaAtiva;
        const nCaps = (c.capitulos || []).length;
        const nCenas = (c.capitulos || []).reduce((s, cap) => s + (cap.notas || []).length, 0);
        const quando = dataFormatada(c.atualizadoEm || c.dataCriacao, true);
        return `
            <button type="button" class="gr-livro ${ativa ? 'gr-livro--ativo' : ''}" data-acao="abrir-campanha" data-id="${escapeHTML(c.id)}" style="--gr-cor:${corValida(c.cor)}" title="${escapeHTML(c.nomeCampanha || '')}">
                <span class="gr-livro__lombada"></span>
                <span class="gr-livro__corpo">
                    <span class="gr-livro__nome">${escapeHTML(c.nomeCampanha || 'Sem nome')}</span>
                    <span class="gr-livro__meta">
                        <span>${nCaps} cap. · ${nCenas} cena${nCenas === 1 ? '' : 's'}</span>
                        ${c.isPublic ? '<i class="fas fa-globe" title="Compartilhada na Comunidade"></i>' : ''}
                        ${quando ? `<span class="gr-livro__data">${escapeHTML(quando)}</span>` : ''}
                    </span>
                </span>
            </button>`;
    };

    const minhas = filtradas.filter(c => c.idMestre === uid);
    const outras = filtradas.filter(c => c.idMestre !== uid);
    let lista = '';
    if (outras.length) {
        lista = `${minhas.length ? `<div class="gr-estante__grupo">Minhas (${minhas.length})</div>${minhas.map(card).join('')}` : ''}
                 <div class="gr-estante__grupo">De outros mestres (${outras.length})</div>${outras.map(card).join('')}`;
    } else {
        lista = minhas.map(card).join('');
    }
    if (!lista) {
        lista = termo
            ? `<div class="gr-vazio">Nada encontrado para “${escapeHTML(termo)}”.</div>`
            : `<div class="gr-vazio">Nenhuma campanha ainda.<br>Clique em <b>Nova</b> para começar seu primeiro livro.</div>`;
    }

    el.innerHTML = `
        <div class="gr-estante__topo">
            <span class="gr-rotulo">Estante <span class="gr-estante__qtd">${todas.length}</span></span>
            <span class="gr-estante__botoes">
                <button type="button" class="gr-btn gr-btn--mini" data-acao="abrir-importacao" title="Importar campanha de um texto (Markdown Grimório ou JSON)"><i class="fas fa-file-import"></i> Importar</button>
                <button type="button" class="gr-btn gr-btn--mini" data-acao="nova-campanha" title="Nova campanha"><i class="fas fa-plus"></i> Nova</button>
            </span>
        </div>
        ${todas.length > 5 ? `<div class="gr-estante__busca"><input type="search" class="gr-input" data-campo="busca-estante" value="${escapeHTML(historiasState.buscaEstante || '')}" placeholder="Buscar campanha…" autocomplete="off"></div>` : ''}
        ${lista}
    `;
}

// --- Sumário ---------------------------------------------------------------------
function renderSumario() {
    const el = document.getElementById('gr-sumario');
    if (!el) return;
    const camp = campAtiva();

    if (!camp) {
        el.innerHTML = `<div class="gr-vazio gr-vazio--alto"><i class="fas fa-book"></i><p>Escolha uma campanha na estante ou crie uma nova.</p></div>`;
        return;
    }

    const caps = camp.capitulos.map((cap, i) => {
        const ativo = cap.idCapitulo === historiasState.idCapituloAtivo;
        const cenas = ativo ? cap.notas.map((n, j) => {
            const t = TIPOS[n.tipo] || TIPOS['post-it'];
            return `<button type="button" class="gr-sumario__cena" data-acao="ir-cena" data-nota="${escapeHTML(n.idNota)}">
                        <i class="fas ${t.icone}"></i> <span>${j + 1}. ${escapeHTML(n.titulo || t.rotulo)}</span>
                    </button>`;
        }).join('') : '';
        return `
            <div class="gr-sumario__cap ${ativo ? 'gr-sumario__cap--ativo' : ''}" data-cap="${escapeHTML(cap.idCapitulo)}">
                <button type="button" class="gr-sumario__capbtn" data-acao="abrir-capitulo" data-cap="${escapeHTML(cap.idCapitulo)}">
                    <span class="gr-sumario__num gr-alca" data-arrastar="capitulo" title="Arraste para reordenar">${i + 1}</span>
                    <span class="gr-sumario__captitulo">${escapeHTML(cap.titulo || 'Capítulo')}</span>
                    <span class="gr-sumario__qtd">${cap.notas.length}</span>
                </button>
                ${cenas ? `<div class="gr-sumario__cenas">${cenas}</div>` : ''}
            </div>`;
    }).join('');

    el.innerHTML = `
        <div class="gr-sumario__capa" style="--gr-cor:${corValida(camp.cor)}">
            <input type="text" class="gr-input gr-input--titulo" data-campo="camp-nome" value="${escapeHTML(camp.nomeCampanha || '')}" placeholder="Nome da campanha" maxlength="80">
            <textarea class="gr-input gr-input--sinopse" data-campo="camp-sinopse" rows="2" placeholder="Sinopse (opcional)…">${escapeHTML(camp.sinopse || '')}</textarea>
            <div class="gr-sumario__opcoes">
                <label class="gr-check ${camp.isPublic ? 'gr-check--on' : ''}">
                    <input type="checkbox" data-campo="camp-publica" ${camp.isPublic ? 'checked' : ''}> Compartilhar na Comunidade
                </label>
                <div class="gr-cores">
                    ${CORES_CAPA.map(c => `<button type="button" class="gr-cor ${c === corValida(camp.cor) ? 'gr-cor--on' : ''}" data-acao="cor-campanha" data-cor="${c}" style="--gr-cor:${c}" title="Cor da capa"></button>`).join('')}
                </div>
            </div>
        </div>
        <div class="gr-sumario__topo">
            <span class="gr-rotulo">Sumário</span>
            <button type="button" class="gr-btn gr-btn--mini" data-acao="novo-capitulo"><i class="fas fa-plus"></i> Capítulo</button>
        </div>
        <div class="gr-sumario__lista">
            ${caps || `<div class="gr-vazio">Sem capítulos. Crie o primeiro.</div>`}
        </div>
        <div class="gr-sumario__rodape">
            <button type="button" class="gr-link" data-acao="exportar-campanha" title="Gerar o texto desta campanha no formato Grimório (para salvar ou enviar a uma IA)"><i class="fas fa-file-export"></i> Exportar</button>
            <button type="button" class="gr-link gr-link--perigo" data-acao="excluir-campanha"><i class="fas fa-trash"></i> Excluir campanha</button>
        </div>
    `;
}

// --- Página ----------------------------------------------------------------------
function renderPagina() {
    const el = document.getElementById('gr-pagina');
    if (!el) return;
    const camp = campAtiva();
    const cap = capAtivo();
    const scroll = el.scrollTop;

    if (!camp) {
        el.innerHTML = `
            <div class="gr-vazio gr-vazio--pagina">
                <i class="fas fa-feather-alt"></i>
                <h3>O livro está fechado</h3>
                <p>Escolha uma campanha na estante à esquerda ou crie uma nova para começar a escrever.</p>
            </div>`;
        return;
    }
    if (!cap) {
        el.innerHTML = `
            <div class="gr-vazio gr-vazio--pagina">
                <i class="fas fa-bookmark"></i>
                <h3>${escapeHTML(camp.nomeCampanha || 'Campanha')}</h3>
                ${camp.sinopse ? `<p class="gr-vazio__sinopse">${escapeHTML(camp.sinopse)}</p>` : ''}
                <p>Escolha um capítulo no sumário${camp.capitulos.length ? '' : ' — ou crie o primeiro'}.</p>
            </div>`;
        return;
    }

    const idx = camp.capitulos.indexOf(cap);
    const leitura = historiasState.modoLeitura;
    const cenas = cap.notas.map((n, i) => leitura ? htmlCenaLeitura(n, i, cap) : htmlCenaEdicao(n, i, cap)).join('');

    el.innerHTML = `
        <div class="gr-folha ${leitura ? 'gr-folha--leitura' : ''}" style="--gr-cor:${corValida(camp.cor)}">
            <div class="gr-folha__cabecalho">
                <div class="gr-folha__capinfo">
                    <span class="gr-folha__sobre">${escapeHTML(camp.nomeCampanha || '')} · Capítulo ${idx + 1}</span>
                    ${leitura
                        ? `<h2 class="gr-folha__titulo">${escapeHTML(cap.titulo || 'Capítulo')}</h2>`
                        : `<input type="text" class="gr-input gr-input--cap" data-campo="cap-titulo" value="${escapeHTML(cap.titulo || '')}" placeholder="Título do capítulo" maxlength="120">`}
                </div>
                <div class="gr-folha__acoes">
                    <button type="button" class="gr-btn gr-btn--mini ${leitura ? 'gr-btn--ativo' : ''}" data-acao="modo-leitura" title="Alternar modo leitura"><i class="fas ${leitura ? 'fa-pen' : 'fa-glasses'}"></i> ${leitura ? 'Editar' : 'Ler'}</button>
                    ${leitura ? '' : `
                    <button type="button" class="gr-btn gr-btn--icone" data-acao="mover-capitulo" data-dir="-1" title="Mover capítulo para cima" ${idx === 0 ? 'disabled' : ''}><i class="fas fa-arrow-up"></i></button>
                    <button type="button" class="gr-btn gr-btn--icone" data-acao="mover-capitulo" data-dir="1" title="Mover capítulo para baixo" ${idx === camp.capitulos.length - 1 ? 'disabled' : ''}><i class="fas fa-arrow-down"></i></button>
                    <button type="button" class="gr-btn gr-btn--icone gr-btn--perigo" data-acao="excluir-capitulo" title="Excluir capítulo"><i class="fas fa-trash"></i></button>`}
                </div>
            </div>

            <div class="gr-folha__cenas">
                ${cenas || `<div class="gr-vazio">Capítulo em branco. Adicione a primeira cena abaixo.</div>`}
            </div>

            ${leitura ? '' : `
            <div class="gr-folha__adicionar">
                <span class="gr-rotulo">Adicionar</span>
                ${Object.entries(TIPOS).map(([tipo, t]) => `<button type="button" class="gr-btn gr-btn--mini" data-acao="nova-cena" data-tipo="${tipo}"><i class="fas ${t.icone}"></i> ${t.rotulo}</button>`).join('')}
            </div>`}
        </div>
    `;
    ajustarAlturas(el);
    el.scrollTop = scroll;
}

function htmlChipsVinculos(nota, editavel) {
    const lista = nota.vinculos?.lista || [];
    const chips = lista.map(v => {
        const def = VINCULOS[v.tipo] || { icone: 'fa-link', rotulo: v.tipo };
        const nome = v.nome || nomeDoVinculo(v.tipo, v.id) || 'Sem nome';
        const img = imagemDoVinculo(v.tipo, v.id);
        return `<span class="gr-chip gr-chip--${escapeHTML(v.tipo)}">
                    <button type="button" class="gr-chip__corpo" data-acao="ver-vinculo" data-tipo="${escapeHTML(v.tipo)}" data-id="${escapeHTML(v.id)}" title="${escapeHTML(def.rotulo)} — ver ficha">
                        ${img ? `<img src="${escapeHTML(img)}" alt="" loading="lazy">` : `<i class="fas ${def.icone}"></i>`}
                        <span>${escapeHTML(nome)}</span>
                    </button>
                    ${editavel ? `<button type="button" class="gr-chip__x" data-acao="remover-vinculo" data-nota="${escapeHTML(nota.idNota)}" data-tipo="${escapeHTML(v.tipo)}" data-id="${escapeHTML(v.id)}" title="Remover vínculo">&times;</button>` : ''}
                </span>`;
    }).join('');
    return chips;
}

function htmlLigacoes(nota, cap, editavel) {
    const saidas = cap.conexoes.filter(c => c.origem === nota.idNota);
    const entradas = cap.conexoes.filter(c => c.destino === nota.idNota);
    const nomeCena = id => {
        const n = cap.notas.find(x => x.idNota === id);
        if (!n) return null;
        return `${cap.notas.indexOf(n) + 1}. ${n.titulo || (TIPOS[n.tipo] || TIPOS['post-it']).rotulo}`;
    };

    const chipsSaida = saidas.map(c => {
        const nome = nomeCena(c.destino);
        if (!nome) return '';
        return `<span class="gr-chip gr-chip--ligacao">
                    <button type="button" class="gr-chip__ir" data-acao="ir-cena" data-nota="${escapeHTML(c.destino)}"><i class="fas fa-arrow-right"></i> ${escapeHTML(nome)}</button>
                    ${editavel ? `<button type="button" class="gr-chip__x" data-acao="remover-ligacao" data-id="${escapeHTML(c.idConexao)}" title="Remover ligação">&times;</button>` : ''}
                </span>`;
    }).join('');

    const vemDe = entradas.map(c => nomeCena(c.origem)).filter(Boolean);
    const textoEntradas = vemDe.length ? `<span class="gr-ligacoes__entrada" title="Cenas que levam até aqui"><i class="fas fa-level-down-alt"></i> vem de: ${vemDe.map(escapeHTML).join(', ')}</span>` : '';

    const outras = cap.notas.filter(n => n.idNota !== nota.idNota && !saidas.some(s => s.destino === n.idNota));
    const seletor = editavel && outras.length ? `
        <select class="gr-select" data-campo="ligacao" data-nota="${escapeHTML(nota.idNota)}">
            <option value="">→ leva a…</option>
            ${outras.map(n => `<option value="${escapeHTML(n.idNota)}">${escapeHTML(nomeCena(n.idNota))}</option>`).join('')}
        </select>` : '';

    if (!chipsSaida && !textoEntradas && !seletor) return '';
    return `<div class="gr-ligacoes">${chipsSaida}${seletor}${textoEntradas}</div>`;
}

function htmlRetratoDialogo(nota) {
    const npc = (nota.vinculos?.lista || []).find(v => v.tipo === 'npc' || v.tipo === 'personagem' || v.tipo === 'monstro');
    if (!npc) return '';
    const img = imagemDoVinculo(npc.tipo, npc.id);
    const nome = npc.nome || nomeDoVinculo(npc.tipo, npc.id) || '';
    return `<div class="gr-cena__falante">
                ${img ? `<img src="${escapeHTML(img)}" alt="" loading="lazy">` : `<i class="fas ${VINCULOS[npc.tipo].icone}"></i>`}
                <span>${escapeHTML(nome)}</span>
            </div>`;
}

function htmlCenaEdicao(nota, i, cap) {
    const t = TIPOS[nota.tipo] || TIPOS['post-it'];
    const id = escapeHTML(nota.idNota);
    return `
        <article id="gr-cena-${id}" class="gr-cena ${t.classe}" data-nota="${id}">
            <header class="gr-cena__cab">
                <span class="gr-cena__num gr-alca" data-arrastar="cena" title="Arraste para reordenar"><i class="fas fa-grip-vertical"></i>${i + 1}</span>
                <select class="gr-select gr-select--tipo" data-campo="nota-tipo" data-nota="${id}" title="Tipo da cena">
                    ${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${k === nota.tipo ? 'selected' : ''}>${v.rotulo}</option>`).join('')}
                </select>
                <input type="text" class="gr-input gr-input--cena" data-campo="nota-titulo" data-nota="${id}" value="${escapeHTML(nota.titulo || '')}" placeholder="Título da ${t.rotulo.toLowerCase()}" maxlength="120">
                <div class="gr-cena__acoes">
                    <button type="button" class="gr-btn gr-btn--icone" data-acao="mover-cena" data-nota="${id}" data-dir="-1" title="Subir" ${i === 0 ? 'disabled' : ''}><i class="fas fa-arrow-up"></i></button>
                    <button type="button" class="gr-btn gr-btn--icone" data-acao="mover-cena" data-nota="${id}" data-dir="1" title="Descer" ${i === cap.notas.length - 1 ? 'disabled' : ''}><i class="fas fa-arrow-down"></i></button>
                    <button type="button" class="gr-btn gr-btn--icone gr-btn--perigo" data-acao="excluir-cena" data-nota="${id}" title="Excluir cena"><i class="fas fa-trash"></i></button>
                </div>
            </header>
            ${nota.tipo === 'dialogo' ? htmlRetratoDialogo(nota) : ''}
            <textarea class="gr-cena__texto" data-campo="nota-texto" data-nota="${id}" rows="2" placeholder="${nota.tipo === 'dialogo' ? 'O que o personagem diz…' : 'Escreva a cena: o que acontece, o que os jogadores veem, ganchos, segredos do mestre…'}">${escapeHTML(nota.conteudo || '')}</textarea>
            <footer class="gr-cena__rodape">
                <div class="gr-chips">
                    ${htmlChipsVinculos(nota, true)}
                    <button type="button" class="gr-chip gr-chip--add" data-acao="abrir-vinculo" data-nota="${id}"><i class="fas fa-link"></i> Vincular</button>
                </div>
                ${htmlLigacoes(nota, cap, true)}
            </footer>
        </article>`;
}

function htmlCenaLeitura(nota, i, cap) {
    const t = TIPOS[nota.tipo] || TIPOS['post-it'];
    const id = escapeHTML(nota.idNota);
    const chips = htmlChipsVinculos(nota, false);
    const ligacoes = htmlLigacoes(nota, cap, false);
    return `
        <article id="gr-cena-${id}" class="gr-cena gr-cena--leitura ${t.classe}" data-nota="${id}">
            <header class="gr-cena__cab">
                <span class="gr-cena__num">${i + 1}</span>
                <span class="gr-cena__tipo"><i class="fas ${t.icone}"></i> ${t.rotulo}</span>
                <h3 class="gr-cena__titulo">${escapeHTML(nota.titulo || t.rotulo)}</h3>
            </header>
            ${nota.tipo === 'dialogo' ? htmlRetratoDialogo(nota) : ''}
            <div class="gr-leitura ${nota.tipo === 'dialogo' ? 'gr-leitura--fala' : ''}">${paragrafos(nota.conteudo)}</div>
            ${chips || ligacoes ? `<footer class="gr-cena__rodape"><div class="gr-chips">${chips}</div>${ligacoes}</footer>` : ''}
        </article>`;
}

function ajustarAlturas(raiz) {
    (raiz || document).querySelectorAll('textarea.gr-cena__texto, textarea.gr-input--sinopse').forEach(autoAltura);
}

function autoAltura(ta) {
    ta.style.height = 'auto';
    ta.style.height = (ta.scrollHeight + 2) + 'px';
}

// ---------------------------------------------------------------------------------
// Eventos (delegação)
// ---------------------------------------------------------------------------------
function tratarInput(e) {
    const el = e.target;
    const campo = el.dataset?.campo;
    if (!campo) return;
    const camp = campAtiva();

    if (campo === 'vinc-busca') {
        historiasState.vinculo.busca = el.value;
        renderListaVinculo();
        return;
    }
    if (campo === 'importar-texto') {
        const btn = document.getElementById('gr-importar-confirmar');
        if (btn) btn.disabled = true;
        historiasState.importacao = null;
        return;
    }
    if (campo === 'busca-estante') {
        historiasState.buscaEstante = el.value;
        renderEstante();
        const inp = document.querySelector('[data-campo="busca-estante"]');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        return;
    }
    if (!camp) return;

    if (campo === 'camp-nome') { camp.nomeCampanha = el.value; agendarSalvar(camp); return; }
    if (campo === 'camp-sinopse') { camp.sinopse = el.value; autoAltura(el); agendarSalvar(camp); return; }

    const cap = capAtivo();
    if (!cap) return;
    if (campo === 'cap-titulo') { cap.titulo = el.value; agendarSalvar(camp); return; }

    const nota = cap.notas.find(n => n.idNota === el.dataset.nota);
    if (!nota) return;
    if (campo === 'nota-titulo') { nota.titulo = el.value; agendarSalvar(camp); }
    else if (campo === 'nota-texto') { nota.conteudo = el.value; autoAltura(el); agendarSalvar(camp); }
}

function tratarChange(e) {
    const el = e.target;
    const campo = el.dataset?.campo;
    if (!campo) return;

    if (campo === 'importar-arquivo') {
        const arq = el.files && el.files[0];
        if (!arq) return;
        arq.text().then(txt => {
            const ta = document.getElementById('gr-importar-texto');
            if (ta) { ta.value = txt; window.criarHistorias.previaImportacao(); }
        }).catch(err => console.error('[Histórias] Falha ao ler arquivo', err));
        return;
    }
    if (campo === 'importar-modo' || campo === 'importar-texto') {
        const btn = document.getElementById('gr-importar-confirmar');
        if (btn) btn.disabled = true;
        return;
    }

    const camp = campAtiva();
    if (!camp) return;

    if (campo === 'camp-publica') {
        camp.isPublic = !!el.checked;
        el.closest('label')?.classList.toggle('gr-check--on', camp.isPublic);
        agendarSalvar(camp, true);
        renderEstante();
        return;
    }
    if (campo === 'camp-nome' || campo === 'camp-sinopse') {
        agendarSalvar(camp, true);
        renderEstante();
        return;
    }
    const cap = capAtivo();
    if (!cap) return;
    if (campo === 'cap-titulo') { agendarSalvar(camp, true); renderSumario(); return; }

    const nota = cap.notas.find(n => n.idNota === el.dataset.nota);
    if (!nota) return;

    if (campo === 'nota-tipo') {
        nota.tipo = TIPOS[el.value] ? el.value : 'post-it';
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
    } else if (campo === 'ligacao') {
        const destino = el.value;
        if (!destino) return;
        if (!cap.conexoes.some(c => c.origem === nota.idNota && c.destino === destino)) {
            cap.conexoes.push({ idConexao: novoId('con'), origem: nota.idNota, destino });
            agendarSalvar(camp, true);
        }
        renderPagina();
    } else if (campo === 'nota-titulo') {
        agendarSalvar(camp, true);
        renderSumario();
    } else if (campo === 'nota-texto') {
        agendarSalvar(camp, true);
    }
}

// --- Arrastar para reordenar (pointer events: funciona com mouse e toque) ---------
function tratarPointerDown(e) {
    const alca = e.target.closest('[data-arrastar]');
    if (!alca || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (alca.dataset.arrastar === 'cena') {
        iniciarArraste(e, alca.closest('.gr-cena'), '.gr-cena', ids => window.criarHistorias.reordenarNotas(ids));
    } else if (alca.dataset.arrastar === 'capitulo') {
        iniciarArraste(e, alca.closest('.gr-sumario__cap'), '.gr-sumario__cap', ids => window.criarHistorias.reordenarCapitulos(ids));
    }
}

function iniciarArraste(e, item, seletor, aoSoltar) {
    if (!item) return;
    e.preventDefault();
    const lista = item.parentElement;
    const rolavel = item.closest('.gr-pagina, .gr-sumario');
    const ordemInicial = Array.from(lista.children).map(el => el.dataset.nota || el.dataset.cap);
    let moveu = false;

    item.classList.add('gr-arrastando');
    document.body.classList.add('gr-arrastando-body');

    const mover = ev => {
        moveu = true;
        if (rolavel) {
            const r = rolavel.getBoundingClientRect();
            if (ev.clientY < r.top + 40) rolavel.scrollTop -= 12;
            else if (ev.clientY > r.bottom - 40) rolavel.scrollTop += 12;
        }
        const sob = document.elementFromPoint(ev.clientX, ev.clientY);
        const alvo = sob && sob.closest(seletor);
        if (!alvo || alvo === item || alvo.parentElement !== lista) return;
        const ra = alvo.getBoundingClientRect();
        const antes = ev.clientY < ra.top + ra.height / 2;
        lista.insertBefore(item, antes ? alvo : alvo.nextSibling);
    };
    const soltar = () => {
        document.removeEventListener('pointermove', mover);
        document.removeEventListener('pointerup', soltar);
        document.removeEventListener('pointercancel', soltar);
        item.classList.remove('gr-arrastando');
        document.body.classList.remove('gr-arrastando-body');
        const ordem = Array.from(lista.children).map(el => el.dataset.nota || el.dataset.cap);
        if (moveu) historiasState.ignorarProximoClique = true;
        if (ordem.join() !== ordemInicial.join()) aoSoltar(ordem);
    };
    document.addEventListener('pointermove', mover);
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
}

async function tratarClique(e) {
    if (historiasState.ignorarProximoClique) {
        historiasState.ignorarProximoClique = false;
        e.preventDefault();
        return;
    }
    const btn = e.target.closest('[data-acao]');
    if (!btn || btn.disabled) return;
    const acao = btn.dataset.acao;
    const api = window.criarHistorias;

    switch (acao) {
        case 'ver-estante': return api.mostrarWorkspace();
        case 'ver-comunidade': return api.abrirComunidade();
        case 'nova-campanha': return api.novaCampanha();
        case 'abrir-campanha': return api.selecionarCampanha(btn.dataset.id);
        case 'excluir-campanha': return api.excluirCampanha();
        case 'cor-campanha': return api.definirCor(btn.dataset.cor);
        case 'novo-capitulo': return api.novoCapitulo();
        case 'abrir-capitulo': return api.selecionarCapitulo(btn.dataset.cap);
        case 'mover-capitulo': return api.moverCapitulo(parseInt(btn.dataset.dir, 10));
        case 'excluir-capitulo': return api.excluirCapitulo();
        case 'modo-leitura': return api.alternarLeitura();
        case 'nova-cena': return api.adicionarNota(btn.dataset.tipo);
        case 'mover-cena': return api.moverNota(btn.dataset.nota, parseInt(btn.dataset.dir, 10));
        case 'excluir-cena': return api.apagarNota(btn.dataset.nota);
        case 'ir-cena': return api.irParaCena(btn.dataset.nota);
        case 'abrir-vinculo': return api.abrirVinculo(btn.dataset.nota);
        case 'vinc-tab': return api.trocarAbaVinculo(btn.dataset.tipo);
        case 'vinc-add': return api.adicionarVinculo(btn.dataset.tipo, btn.dataset.id, btn.dataset.nome);
        case 'remover-vinculo': return api.removerVinculo(btn.dataset.nota, btn.dataset.tipo, btn.dataset.id);
        case 'ver-vinculo': return api.verFichaVinculo(btn.dataset.tipo, btn.dataset.id);
        case 'remover-ligacao': return api.removerLigacao(btn.dataset.id);
        case 'confirmar-nova-campanha': return api.confirmarNovaCampanha();
        case 'escolher-cor-nova': {
            document.querySelectorAll('#gr-modal .gr-cor').forEach(c => c.classList.toggle('gr-cor--on', c === btn));
            return;
        }
        case 'abrir-importacao': return api.abrirImportacao();
        case 'importar-previa': return api.previaImportacao();
        case 'importar-confirmar': return api.confirmarImportacao();
        case 'importar-abrir': { fecharModal(); return api.selecionarCampanha(btn.dataset.id); }
        case 'exportar-campanha': return api.exportarCampanha();
        case 'abrir-manual': return api.abrirManual();
        case 'copiar-texto': return copiarTexto(btn.dataset.alvo, btn);
        case 'baixar-texto': return baixarTexto(btn.dataset.alvo, btn.dataset.nome);
        case 'comunidade-ler': return api.lerCampanhaComunidade(btn.dataset.id);
        case 'comunidade-copiar': return api.duplicarCampanhaComunidade(btn.dataset.id);
        case 'fechar-modal': return fecharModal();
        default: return;
    }
}

// ---------------------------------------------------------------------------------
// Modal genérico
// ---------------------------------------------------------------------------------
function abrirModal(html, classe = '') {
    fecharModal();
    const wrap = document.createElement('div');
    wrap.id = 'gr-modal';
    wrap.className = 'gr-modal';
    wrap.innerHTML = `
        <div class="gr-modal__fundo" data-acao="fechar-modal"></div>
        <div class="gr-modal__caixa ${classe}">
            <button type="button" class="gr-modal__fechar" data-acao="fechar-modal" title="Fechar (Esc)"><i class="fas fa-times"></i></button>
            ${html}
        </div>`;
    wrap.addEventListener('click', tratarClique);
    wrap.addEventListener('input', tratarInput);
    wrap.addEventListener('change', tratarChange);
    document.body.appendChild(wrap);
    document.addEventListener('keydown', fecharComEsc);
    return wrap;
}

function fecharModal() {
    document.getElementById('gr-modal')?.remove();
    document.removeEventListener('keydown', fecharComEsc);
}

function fecharComEsc(e) {
    if (e.key === 'Escape') fecharModal();
}

// ---------------------------------------------------------------------------------
// Vínculos (popover de busca)
// ---------------------------------------------------------------------------------
async function renderListaVinculo() {
    const lista = document.getElementById('gr-vinc-lista');
    if (!lista) return;
    const { tipo, busca, idNota } = historiasState.vinculo;
    const def = VINCULOS[tipo];
    const cap = capAtivo();
    const nota = cap?.notas.find(n => n.idNota === idNota);
    if (!def || !nota) return;

    lista.innerHTML = `<div class="gr-vazio"><i class="fas fa-spinner fa-spin"></i></div>`;
    let itens = await Promise.resolve(def.fonte());
    if (historiasState.vinculo.tipo !== tipo) return;

    const termo = (busca || '').trim().toLowerCase();
    itens = itens
        .map(x => ({ id: x.id, nome: def.nome(x) || '', img: def.img ? (def.img(x) || '') : '' }))
        .filter(x => x.id && (!termo || x.nome.toLowerCase().includes(termo)))
        .sort((a, b) => a.nome.localeCompare(b.nome))
        .slice(0, 80);

    if (!itens.length) {
        lista.innerHTML = `<div class="gr-vazio">Nada encontrado${termo ? ` para “${escapeHTML(termo)}”` : ''}.</div>`;
        return;
    }
    const ja = new Set((nota.vinculos.lista || []).filter(v => v.tipo === tipo).map(v => v.id));
    lista.innerHTML = itens.map(x => `
        <button type="button" class="gr-vinc__item ${ja.has(x.id) ? 'gr-vinc__item--on' : ''}" data-acao="vinc-add" data-tipo="${tipo}" data-id="${escapeHTML(x.id)}" data-nome="${escapeHTML(x.nome)}">
            ${x.img ? `<img src="${escapeHTML(x.img)}" alt="" loading="lazy">` : `<i class="fas ${def.icone}"></i>`}
            <span>${escapeHTML(x.nome || 'Sem nome')}</span>
            <i class="fas ${ja.has(x.id) ? 'fa-check' : 'fa-plus'} gr-vinc__marca"></i>
        </button>`).join('');
}

// ---------------------------------------------------------------------------------
// Ficha resumida de um vínculo (NPC, monstro, item…)
// ---------------------------------------------------------------------------------
async function objetoDoVinculo(tipo, id) {
    const def = VINCULOS[tipo];
    if (!def) return null;
    const fonte = await Promise.resolve(def.fonte());
    return (fonte || []).find(x => x.id === id) || null;
}

function htmlFichaVinculo(tipo, obj, nomeFallback) {
    const def = VINCULOS[tipo];
    if (!obj) {
        return `<div class="gr-ficha gr-ficha--vazia"><i class="fas ${def.icone}"></i><div><span class="gr-rotulo">${escapeHTML(def.rotulo)}</span><h3>${escapeHTML(nomeFallback || 'Registro não encontrado')}</h3><p>Este registro não está mais no cadastro (pode ter sido excluído).</p></div></div>`;
    }
    const nome = def.nome(obj) || nomeFallback || 'Sem nome';
    const img = def.img ? def.img(obj) : (obj.imagemPrincipal || obj.imageUrls?.imagem1 || '');
    const stats = [];
    const addStat = (rotulo, valor) => { if (valor !== undefined && valor !== null && valor !== '') stats.push(`<span class="gr-ficha__stat"><b>${rotulo}</b>${escapeHTML(String(valor))}</span>`); };
    if (tipo === 'npc' || tipo === 'monstro' || tipo === 'personagem') {
        addStat('Nível', obj.levelPersonagemBase ?? obj.ficha?.level);
        addStat('HP', obj.hpMaxPersonagemBase);
        addStat('MP', obj.mpMaxPersonagemBase);
        addStat('ATK', obj.atk_base);
        addStat('DEF', obj.def_base);
        addStat('EVA', obj.eva_base);
    }
    if (tipo === 'npc') { addStat('Ser', obj.tipoDeSer); addStat('Supremacia', obj.supremacia); }
    if (tipo === 'personagem') addStat('Jogador', obj.jogador?.nome || obj.jogador);
    if (tipo === 'item') { addStat('Tipo', obj.tipo); addStat('Raridade', obj.raridade); addStat('Tier', obj.tier); }

    const blocos = [];
    const addTexto = (rotulo, txt) => { if (txt && String(txt).trim()) blocos.push(`<div class="gr-ficha__bloco"><span class="gr-rotulo">${rotulo}</span>${paragrafos(String(txt))}</div>`); };
    addTexto('Descrição', obj.descricao || obj.description || obj.desc);
    addTexto('História', obj.historia);
    addTexto('Características físicas', obj.caracteristicasFisicas);
    addTexto('Curiosidades', obj.curiosidades);

    return `
        <div class="gr-ficha">
            <div class="gr-ficha__img">${img ? `<img src="${escapeHTML(img)}" alt="">` : `<i class="fas ${def.icone}"></i>`}</div>
            <div class="gr-ficha__info">
                <span class="gr-rotulo">${escapeHTML(def.rotulo)}</span>
                <h3>${escapeHTML(nome)}</h3>
                ${stats.length ? `<div class="gr-ficha__stats">${stats.join('')}</div>` : ''}
                ${blocos.join('') || '<p class="gr-leitura__vazio">Sem descrição cadastrada.</p>'}
            </div>
        </div>`;
}

// ---------------------------------------------------------------------------------
// Importar / exportar (formato Grimório — ver grimorioFormato.js)
// ---------------------------------------------------------------------------------
async function indicesVinculos() {
    const saida = {};
    await Promise.all(Object.entries(VINCULOS).map(async ([tipo, def]) => {
        try {
            const fonte = await Promise.resolve(def.fonte());
            saida[tipo] = (fonte || []).map(x => ({ id: x.id, nome: def.nome(x) || '' })).filter(x => x.id && x.nome);
        } catch (e) {
            console.warn('[Histórias] Sem índice para ' + tipo, e);
            saida[tipo] = [];
        }
    }));
    return saida;
}

function copiarTexto(idAlvo, btn) {
    const el = document.getElementById(idAlvo);
    if (!el) return;
    const texto = el.value ?? el.textContent;
    const ok = () => { if (btn) { const antes = btn.innerHTML; btn.innerHTML = '<i class="fas fa-check"></i> Copiado'; setTimeout(() => { btn.innerHTML = antes; }, 1500); } };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texto).then(ok).catch(() => { el.select?.(); document.execCommand('copy'); ok(); });
    else { el.select?.(); document.execCommand('copy'); ok(); }
}

function baixarTexto(idAlvo, nomeArquivo) {
    const el = document.getElementById(idAlvo);
    if (!el) return;
    const blob = new Blob([el.value ?? el.textContent], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nomeArquivo || 'grimorio.md';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function nomeArquivoDe(nome) {
    return (nome || 'campanha').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'campanha';
}

function htmlResultadoImportacao(res, modo) {
    const linha = x => x.linha ? `<b>L${x.linha}</b> ` : '';
    const erros = res.erros.map(x => `<li>${linha(x)}${escapeHTML(x.msg)}</li>`).join('');
    const avisos = res.avisos.map(x => `<li>${linha(x)}${escapeHTML(x.msg)}</li>`).join('');
    const r = res.resumo || {};
    const ok = !res.erros.length && res.campanha;
    const vincOk = (r.vinculosOk || []).length;
    return `
        ${ok ? `<p class="gr-importar__ok"><i class="fas fa-check-circle"></i> Pronto para importar: <b>${escapeHTML(res.campanha.nomeCampanha)}</b> — ${r.capitulos} capítulo(s), ${r.cenas} cena(s), ${r.ligacoes || 0} ligação(ões), ${vincOk} vínculo(s) encontrado(s)${(r.vinculosFalhos || []).length ? `, <b>${r.vinculosFalhos.length} não encontrado(s)</b>` : ''}. Modo: <b>${modo === 'nova' ? 'criar nova campanha' : 'substituir campanha existente'}</b>.</p>` : `<p class="gr-importar__erro"><i class="fas fa-times-circle"></i> Não dá para importar ainda: corrija os erros abaixo e pré-visualize de novo.</p>`}
        ${erros ? `<div class="gr-importar__lista gr-importar__lista--erro"><span class="gr-rotulo">Erros (${res.erros.length})</span><ul>${erros}</ul></div>` : ''}
        ${avisos ? `<div class="gr-importar__lista gr-importar__lista--aviso"><span class="gr-rotulo">Avisos (${res.avisos.length})</span><ul>${avisos}</ul></div>` : ''}
        ${ok ? `<div class="gr-importar__previa">${res.campanha.capitulos.map((c, i) => `<div><b>${i + 1}. ${escapeHTML(c.titulo)}</b> <span>— ${c.notas.length} cena(s): ${c.notas.map(n => escapeHTML(n.titulo)).join(' · ')}</span></div>`).join('')}</div>` : ''}
    `;
}

// ---------------------------------------------------------------------------------
// API global (o HTML gerado usa data-acao; estes nomes são mantidos por compatibilidade)
// ---------------------------------------------------------------------------------
window.criarHistorias = {

    sincronizar: async function () {
        historiasState.carregado = false;
        await carregarCampanhas();
        renderTudo();
    },

    atualizarSelectCampanhas: function () { renderEstante(); },

    novaCampanha: function () {
        abrirModal(`
            <h3 class="gr-modal__titulo"><i class="fas fa-book"></i> Nova campanha</h3>
            <label class="gr-rotulo" for="gr-nova-nome">Nome</label>
            <input id="gr-nova-nome" type="text" class="gr-input gr-input--modal" placeholder="Ex.: A Queda de Ravena" maxlength="80" autofocus>
            <label class="gr-rotulo" for="gr-nova-sinopse">Sinopse (opcional)</label>
            <textarea id="gr-nova-sinopse" class="gr-input gr-input--modal" rows="3" placeholder="Em uma frase, do que trata esta história?"></textarea>
            <span class="gr-rotulo">Cor da capa</span>
            <div class="gr-cores gr-cores--grande">
                ${CORES_CAPA.map((c, i) => `<button type="button" class="gr-cor ${i === 0 ? 'gr-cor--on' : ''}" data-acao="escolher-cor-nova" data-cor="${c}" style="--gr-cor:${c}"></button>`).join('')}
            </div>
            <div class="gr-modal__acoes">
                <button type="button" class="gr-btn" data-acao="fechar-modal">Cancelar</button>
                <button type="button" class="gr-btn gr-btn--primario" data-acao="confirmar-nova-campanha"><i class="fas fa-feather-alt"></i> Criar</button>
            </div>
        `, 'gr-modal__caixa--pequena');
        const inp = document.getElementById('gr-nova-nome');
        inp?.focus();
        inp?.addEventListener('keydown', ev => { if (ev.key === 'Enter') window.criarHistorias.confirmarNovaCampanha(); });
    },

    confirmarNovaCampanha: async function () {
        const nome = (document.getElementById('gr-nova-nome')?.value || '').trim();
        if (!nome) { document.getElementById('gr-nova-nome')?.focus(); return; }
        const sinopse = (document.getElementById('gr-nova-sinopse')?.value || '').trim();
        const cor = corValida(document.querySelector('#gr-modal .gr-cor--on')?.dataset.cor);
        const uid = uidAtual();
        if (!uid) return alert('Usuário não identificado.');

        const nova = normalizarCampanha({
            idMestre: uid,
            nomeCampanha: nome,
            sinopse,
            cor,
            isPublic: false,
            dataCriacao: serverTimestamp(),
            capitulos: [{ idCapitulo: novoId('cap'), titulo: 'Capítulo 1', notas: [], conexoes: [] }]
        });
        try {
            const ref = doc(collection(db, COLLECTION_HISTORIAS));
            const { id, ...dados } = nova;
            await setDoc(ref, dados);
            nova.id = ref.id;
            historiasState.campanhas.push(nova);
            fecharModal();
            this.selecionarCampanha(nova.id);
            this.selecionarCapitulo(nova.capitulos[0].idCapitulo);
        } catch (e) {
            console.error('[Histórias] Erro ao criar campanha', e);
            alert('Erro ao criar campanha.');
        }
    },

    selecionarCampanha: function (idCampanha) {
        historiasState.idCampanhaAtiva = idCampanha || null;
        const camp = campAtiva();
        historiasState.idCapituloAtivo = camp && camp.capitulos.length ? camp.capitulos[0].idCapitulo : null;
        historiasState.modoLeitura = false;
        this.mostrarWorkspace();
        renderTudo();
    },

    excluirCampanha: async function () {
        const camp = campAtiva();
        if (!camp) return;
        if (!confirm(`Excluir a campanha "${camp.nomeCampanha}" com todos os capítulos? Isso não pode ser desfeito.`)) return;
        try {
            historiasState.pendentes.delete(camp.id);
            clearTimeout(historiasState.timers.get(camp.id));
            await deleteDoc(doc(db, COLLECTION_HISTORIAS, camp.id));
            historiasState.campanhas = historiasState.campanhas.filter(c => c.id !== camp.id);
            historiasState.idCampanhaAtiva = null;
            historiasState.idCapituloAtivo = null;
            renderTudo();
        } catch (e) {
            console.error('[Histórias] Erro ao excluir campanha', e);
            alert('Não foi possível excluir a campanha.');
        }
    },

    definirCor: function (cor) {
        const camp = campAtiva();
        if (!camp) return;
        camp.cor = corValida(cor);
        agendarSalvar(camp, true);
        renderTudo();
    },

    alternarVisibilidadeCampanha: async function (idCampanha, isPublic) {
        const camp = historiasState.campanhas.find(c => c.id === idCampanha);
        if (!camp) return;
        camp.isPublic = !!isPublic;
        agendarSalvar(camp, true);
        renderEstante();
        renderSumario();
    },

    novoCapitulo: function () {
        const camp = campAtiva();
        if (!camp) return;
        const novo = { idCapitulo: novoId('cap'), titulo: `Capítulo ${camp.capitulos.length + 1}`, notas: [], conexoes: [] };
        camp.capitulos.push(novo);
        agendarSalvar(camp, true);
        this.selecionarCapitulo(novo.idCapitulo);
        setTimeout(() => document.querySelector('#gr-pagina [data-campo="cap-titulo"]')?.select(), 50);
    },

    selecionarCapitulo: function (idCapitulo) {
        historiasState.idCapituloAtivo = idCapitulo;
        renderSumario();
        renderPagina();
        const pagina = document.getElementById('gr-pagina');
        if (pagina) pagina.scrollTop = 0;
    },

    moverCapitulo: function (dir) {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap) return;
        const i = camp.capitulos.indexOf(cap);
        const j = i + dir;
        if (j < 0 || j >= camp.capitulos.length) return;
        [camp.capitulos[i], camp.capitulos[j]] = [camp.capitulos[j], camp.capitulos[i]];
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
    },

    excluirCapitulo: function () {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap) return;
        const aviso = cap.notas.length ? ` e suas ${cap.notas.length} cena(s)` : '';
        if (!confirm(`Excluir o capítulo "${cap.titulo}"${aviso}?`)) return;
        camp.capitulos = camp.capitulos.filter(c => c !== cap);
        historiasState.idCapituloAtivo = camp.capitulos[0]?.idCapitulo || null;
        agendarSalvar(camp, true);
        renderTudo();
    },

    alternarLeitura: function () {
        historiasState.modoLeitura = !historiasState.modoLeitura;
        renderPagina();
    },

    adicionarNota: function (tipo) {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap) return;
        const t = TIPOS[tipo] ? tipo : 'post-it';
        const nota = { idNota: novoId('nota'), tipo: t, titulo: '', conteudo: '', vinculos: { npc: '', monstro: '', lista: [] } };
        cap.notas.push(nota);
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
        const el = document.getElementById(`gr-cena-${nota.idNota}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.querySelector('[data-campo="nota-titulo"]')?.focus();
    },

    atualizarNota: function (idNota, campo, valor) {
        const camp = campAtiva();
        const cap = capAtivo();
        const nota = cap?.notas.find(n => n.idNota === idNota);
        if (!camp || !nota) return;
        if (campo === 'npc' || campo === 'monstro') {
            nota.vinculos.lista = nota.vinculos.lista.filter(v => v.tipo !== campo);
            if (valor) nota.vinculos.lista.push({ tipo: campo, id: valor, nome: nomeDoVinculo(campo, valor) });
            sincronizarVinculosLegados(nota);
        } else {
            nota[campo] = valor;
        }
        agendarSalvar(camp);
    },

    moverNota: function (idNota, dir) {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap) return;
        const i = cap.notas.findIndex(n => n.idNota === idNota);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= cap.notas.length) return;
        [cap.notas[i], cap.notas[j]] = [cap.notas[j], cap.notas[i]];
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
        document.getElementById(`gr-cena-${idNota}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },

    apagarNota: function (idNota) {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap) return;
        const nota = cap.notas.find(n => n.idNota === idNota);
        if (!nota) return;
        if ((nota.conteudo || '').trim() && !confirm(`Excluir a cena "${nota.titulo || 'sem título'}"?`)) return;
        cap.notas = cap.notas.filter(n => n.idNota !== idNota);
        cap.conexoes = cap.conexoes.filter(c => c.origem !== idNota && c.destino !== idNota);
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
    },

    irParaCena: function (idNota) {
        const el = document.getElementById(`gr-cena-${idNota}`);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('gr-cena--destaque');
        setTimeout(() => el.classList.remove('gr-cena--destaque'), 1200);
    },

    abrirFocoNota: function (idNota) { this.irParaCena(idNota); },

    // --- Vínculos ---
    abrirVinculo: function (idNota) {
        const cap = capAtivo();
        const nota = cap?.notas.find(n => n.idNota === idNota);
        if (!nota) return;
        historiasState.vinculo = { idNota, tipo: historiasState.vinculo.tipo || 'npc', busca: '' };
        abrirModal(`
            <h3 class="gr-modal__titulo"><i class="fas fa-link"></i> Vincular à cena <em>${escapeHTML(nota.titulo || (TIPOS[nota.tipo] || TIPOS['post-it']).rotulo)}</em></h3>
            <div id="gr-vinc-abas" class="gr-vinc__abas">
                ${Object.entries(VINCULOS).map(([k, v]) => `<button type="button" class="gr-tab gr-tab--mini ${k === historiasState.vinculo.tipo ? 'gr-tab--ativa' : ''}" data-acao="vinc-tab" data-tipo="${k}"><i class="fas ${v.icone}"></i> ${v.rotulo}</button>`).join('')}
            </div>
            <input id="gr-vinc-busca" type="search" class="gr-input gr-input--modal" data-campo="vinc-busca" placeholder="Buscar pelo nome…" autocomplete="off">
            <div id="gr-vinc-lista" class="gr-vinc__lista custom-scroll"></div>
            <p class="gr-modal__dica">Clique para adicionar ou remover. Você pode vincular vários de cada tipo.</p>
        `, 'gr-modal__caixa--vinculo');
        document.getElementById('gr-vinc-busca')?.focus();
        renderListaVinculo();
    },

    trocarAbaVinculo: function (tipo) {
        if (!VINCULOS[tipo]) return;
        historiasState.vinculo.tipo = tipo;
        document.querySelectorAll('#gr-vinc-abas .gr-tab').forEach(b => b.classList.toggle('gr-tab--ativa', b.dataset.tipo === tipo));
        renderListaVinculo();
    },

    adicionarVinculo: function (tipo, id, nome) {
        const camp = campAtiva();
        const cap = capAtivo();
        const nota = cap?.notas.find(n => n.idNota === historiasState.vinculo.idNota);
        if (!camp || !nota || !VINCULOS[tipo] || !id) return;
        const existe = nota.vinculos.lista.findIndex(v => v.tipo === tipo && v.id === id);
        if (existe >= 0) nota.vinculos.lista.splice(existe, 1);
        else nota.vinculos.lista.push({ tipo, id, nome: nome || nomeDoVinculo(tipo, id) });
        sincronizarVinculosLegados(nota);
        agendarSalvar(camp, true);
        renderPagina();
        renderListaVinculo();
    },

    removerVinculo: function (idNota, tipo, id) {
        const camp = campAtiva();
        const cap = capAtivo();
        const nota = cap?.notas.find(n => n.idNota === idNota);
        if (!camp || !nota) return;
        nota.vinculos.lista = nota.vinculos.lista.filter(v => !(v.tipo === tipo && v.id === id));
        sincronizarVinculosLegados(nota);
        agendarSalvar(camp, true);
        renderPagina();
    },

    // --- Importar / exportar / manual ---
    abrirImportacao: function () {
        const minhas = historiasState.campanhas.filter(c => c.idMestre === uidAtual() || ehAdmin());
        historiasState.importacao = null;
        abrirModal(`
            <h3 class="gr-modal__titulo" id="gr-importar-titulo"><i class="fas fa-file-import"></i> Importar campanha</h3>
            <p class="gr-modal__dica gr-modal__dica--topo">Cole abaixo um texto no <b>formato Grimório</b> (Markdown) ou o JSON de uma campanha. O botão <b>Manual para IA</b>, no topo da página, explica o formato e lista os nomes do seu mundo.</p>
            <label class="gr-rotulo" for="gr-importar-texto">Texto da campanha</label>
            <textarea id="gr-importar-texto" class="gr-input gr-input--modal gr-input--codigo" data-campo="importar-texto" rows="12" spellcheck="false" placeholder="# Campanha: Nome&#10;cor: azul&#10;sinopse: …&#10;&#10;## Capítulo: Título&#10;&#10;### Cena: Título&#10;npc: Nome do NPC&#10;&#10;Texto da cena…" aria-describedby="gr-importar-resultado"></textarea>
            <div class="gr-importar__linha">
                <label class="gr-btn gr-btn--mini" title="Ou escolha um arquivo .md / .txt / .json"><i class="fas fa-folder-open"></i> Arquivo… <input type="file" id="gr-importar-arquivo" data-campo="importar-arquivo" accept=".md,.txt,.json,text/markdown,text/plain,application/json" class="gr-oculto"></label>
                <label class="gr-rotulo" for="gr-importar-modo">O que fazer</label>
                <select id="gr-importar-modo" class="gr-select" data-campo="importar-modo">
                    <option value="nova">Criar nova campanha</option>
                    ${minhas.map(c => `<option value="${escapeHTML(c.id)}">Substituir: ${escapeHTML(c.nomeCampanha || 'Sem nome')}</option>`).join('')}
                </select>
            </div>
            <div id="gr-importar-resultado" class="gr-importar__resultado" role="status" aria-live="polite"><span class="gr-rotulo">Resultado</span><p>Clique em <b>Pré-visualizar</b> para validar o texto antes de importar.</p></div>
            <div class="gr-modal__acoes">
                <button type="button" class="gr-btn" data-acao="fechar-modal">Cancelar</button>
                <button type="button" id="gr-importar-previa" class="gr-btn" data-acao="importar-previa"><i class="fas fa-search"></i> Pré-visualizar</button>
                <button type="button" id="gr-importar-confirmar" class="gr-btn gr-btn--primario" data-acao="importar-confirmar" disabled><i class="fas fa-file-import"></i> Importar campanha</button>
            </div>
        `, 'gr-modal__caixa--importar');
        document.getElementById('gr-importar-texto')?.focus();
    },

    previaImportacao: async function () {
        const ta = document.getElementById('gr-importar-texto');
        const saida = document.getElementById('gr-importar-resultado');
        const btnOk = document.getElementById('gr-importar-confirmar');
        if (!ta || !saida) return;
        const texto = ta.value;
        if (!texto.trim()) {
            saida.innerHTML = `<span class="gr-rotulo">Resultado</span><p class="gr-importar__erro"><i class="fas fa-times-circle"></i> O campo de texto está vazio.</p>`;
            if (btnOk) btnOk.disabled = true;
            return;
        }
        saida.innerHTML = `<span class="gr-rotulo">Resultado</span><p><i class="fas fa-spinner fa-spin"></i> Validando…</p>`;
        const indices = await indicesVinculos();
        const res = parsearGrimorio(texto, { indices, novoId });
        const modo = document.getElementById('gr-importar-modo')?.value || 'nova';
        historiasState.importacao = res.campanha ? { campanha: res.campanha, modo, resumo: res.resumo } : null;
        saida.innerHTML = `<span class="gr-rotulo">Resultado</span>` + htmlResultadoImportacao(res, modo);
        if (btnOk) btnOk.disabled = !res.campanha;
    },

    confirmarImportacao: async function () {
        const imp = historiasState.importacao;
        const saida = document.getElementById('gr-importar-resultado');
        const btnOk = document.getElementById('gr-importar-confirmar');
        if (!imp || !saida) return;
        const modoAtual = document.getElementById('gr-importar-modo')?.value || 'nova';
        if (modoAtual !== imp.modo) { imp.modo = modoAtual; }
        const uid = uidAtual();
        if (!uid) return alert('Usuário não identificado.');
        if (btnOk) btnOk.disabled = true;
        saida.innerHTML = `<span class="gr-rotulo">Resultado</span><p><i class="fas fa-spinner fa-spin"></i> Gravando…</p>`;

        try {
            let camp;
            if (imp.modo === 'nova') {
                camp = normalizarCampanha({ ...imp.campanha, idMestre: uid, dataCriacao: serverTimestamp() });
                const ref = doc(collection(db, COLLECTION_HISTORIAS));
                const { id, ...dados } = camp;
                await setDoc(ref, dados);
                camp.id = ref.id;
                historiasState.campanhas.push(camp);
            } else {
                camp = historiasState.campanhas.find(c => c.id === imp.modo);
                if (!camp) throw new Error('Campanha a substituir não encontrada.');
                camp.nomeCampanha = imp.campanha.nomeCampanha;
                camp.sinopse = imp.campanha.sinopse;
                camp.cor = imp.campanha.cor;
                camp.capitulos = imp.campanha.capitulos;
                await agendarSalvar(camp, true);
            }
            historiasState.campanhas.sort(ordemEstante);
            historiasState.importacao = null;
            const r = imp.resumo || {};
            saida.innerHTML = `<span class="gr-rotulo">Resultado</span>
                <p class="gr-importar__ok" id="gr-importar-sucesso"><i class="fas fa-check-circle"></i> <b>Campanha importada com sucesso:</b> “${escapeHTML(camp.nomeCampanha)}” — ${r.capitulos} capítulo(s), ${r.cenas} cena(s)${(r.vinculosFalhos || []).length ? `; ${r.vinculosFalhos.length} vínculo(s) não encontrado(s) ficaram de fora` : ''}.</p>
                <div class="gr-modal__acoes"><button type="button" class="gr-btn gr-btn--primario" data-acao="importar-abrir" data-id="${escapeHTML(camp.id)}"><i class="fas fa-book-open"></i> Abrir campanha</button></div>`;
            renderEstante();
            if (historiasState.idCampanhaAtiva === camp.id) { renderSumario(); renderPagina(); }
        } catch (e) {
            console.error('[Histórias] Erro ao importar', e);
            saida.innerHTML = `<span class="gr-rotulo">Resultado</span><p class="gr-importar__erro"><i class="fas fa-times-circle"></i> Erro ao gravar a campanha: ${escapeHTML(e.message || String(e))}</p>`;
            if (btnOk) btnOk.disabled = false;
        }
    },

    exportarCampanha: function () {
        const camp = campAtiva();
        if (!camp) return;
        const md = gerarMarkdown(camp, (tipo, id, nome) => nomeDoVinculo(tipo, id) || nome);
        const arquivo = nomeArquivoDe(camp.nomeCampanha) + '.md';
        abrirModal(`
            <h3 class="gr-modal__titulo"><i class="fas fa-file-export"></i> Exportar <em>${escapeHTML(camp.nomeCampanha || '')}</em></h3>
            <p class="gr-modal__dica gr-modal__dica--topo">Texto no formato Grimório. Copie para uma IA revisar/ampliar e depois use <b>Importar → Substituir</b> para trazer de volta.</p>
            <textarea id="gr-exportar-texto" class="gr-input gr-input--modal gr-input--codigo" rows="16" readonly spellcheck="false">${escapeHTML(md)}</textarea>
            <div class="gr-modal__acoes">
                <button type="button" class="gr-btn" data-acao="baixar-texto" data-alvo="gr-exportar-texto" data-nome="${escapeHTML(arquivo)}"><i class="fas fa-download"></i> Baixar ${escapeHTML(arquivo)}</button>
                <button type="button" class="gr-btn gr-btn--primario" data-acao="copiar-texto" data-alvo="gr-exportar-texto"><i class="fas fa-copy"></i> Copiar</button>
            </div>
        `, 'gr-modal__caixa--importar');
    },

    abrirManual: async function () {
        const modal = abrirModal(`
            <h3 class="gr-modal__titulo"><i class="fas fa-robot"></i> Manual para IA</h3>
            <p class="gr-modal__dica gr-modal__dica--topo">Cole este texto na sua IA (como instrução fixa do projeto). Ele explica o formato, o passo a passo para importar no site e lista os nomes cadastrados no seu mundo — assim a IA escreve a campanha já com os vínculos certos. Versão sem a lista de nomes: <a href="/docs/grimorio-formato.md" target="_blank" rel="noopener">/docs/grimorio-formato.md</a>.</p>
            <textarea id="gr-manual-texto" class="gr-input gr-input--modal gr-input--codigo" rows="16" readonly spellcheck="false">Montando o manual com os nomes do seu mundo…</textarea>
            <div class="gr-modal__acoes">
                <button type="button" class="gr-btn" data-acao="baixar-texto" data-alvo="gr-manual-texto" data-nome="manual-grimorio-imperiall.md"><i class="fas fa-download"></i> Baixar .md</button>
                <button type="button" class="gr-btn gr-btn--primario" data-acao="copiar-texto" data-alvo="gr-manual-texto"><i class="fas fa-copy"></i> Copiar</button>
            </div>
        `, 'gr-modal__caixa--importar');
        const indices = await indicesVinculos();
        if (!document.body.contains(modal)) return;
        const nomes = {};
        Object.entries(indices).forEach(([tipo, lista]) => { nomes[tipo] = lista.map(x => x.nome); });
        const ta = document.getElementById('gr-manual-texto');
        if (ta) ta.value = gerarManual({ nomes, urlSite: window.location.origin });
    },

    verFichaVinculo: async function (tipo, id) {
        if (!VINCULOS[tipo] || !id) return;
        const nomeSalvo = capAtivo()?.notas.flatMap(n => n.vinculos?.lista || []).find(v => v.tipo === tipo && v.id === id)?.nome
            || (historiasState.tabelas.__comunidade || []).flatMap(c => c.capitulos).flatMap(cap => cap.notas).flatMap(n => n.vinculos?.lista || []).find(v => v.tipo === tipo && v.id === id)?.nome;
        const modal = abrirModal(`<div class="gr-vazio"><i class="fas fa-spinner fa-spin"></i></div>`, 'gr-modal__caixa--ficha');
        const obj = await objetoDoVinculo(tipo, id);
        const caixa = modal.querySelector('.gr-modal__caixa');
        if (!caixa || !document.body.contains(modal)) return;
        caixa.querySelector('.gr-vazio')?.remove();
        caixa.insertAdjacentHTML('beforeend', htmlFichaVinculo(tipo, obj, nomeSalvo));
    },

    reordenarNotas: function (ids) {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap || !Array.isArray(ids)) return;
        const porId = new Map(cap.notas.map(n => [n.idNota, n]));
        const novas = ids.map(id => porId.get(id)).filter(Boolean);
        if (novas.length !== cap.notas.length) return;
        cap.notas = novas;
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
    },

    reordenarCapitulos: function (ids) {
        const camp = campAtiva();
        if (!camp || !Array.isArray(ids)) return;
        const porId = new Map(camp.capitulos.map(c => [c.idCapitulo, c]));
        const novos = ids.map(id => porId.get(id)).filter(Boolean);
        if (novos.length !== camp.capitulos.length) return;
        camp.capitulos = novos;
        agendarSalvar(camp, true);
        renderSumario();
        renderPagina();
    },

    removerLigacao: function (idConexao) {
        const camp = campAtiva();
        const cap = capAtivo();
        if (!camp || !cap) return;
        cap.conexoes = cap.conexoes.filter(c => c.idConexao !== idConexao);
        agendarSalvar(camp, true);
        renderPagina();
    },

    // --- Abas superiores ---
    mostrarWorkspace: function () {
        document.getElementById('gr-workspace')?.classList.remove('hidden');
        document.getElementById('gr-comunidade')?.classList.add('hidden');
        document.querySelectorAll('.gr-topo__acoes .gr-tab').forEach(b => b.classList.toggle('gr-tab--ativa', b.dataset.acao === 'ver-estante'));
    },

    abrirComunidade: async function () {
        document.getElementById('gr-workspace')?.classList.add('hidden');
        const area = document.getElementById('gr-comunidade');
        if (!area) return;
        area.classList.remove('hidden');
        document.querySelectorAll('.gr-topo__acoes .gr-tab').forEach(b => b.classList.toggle('gr-tab--ativa', b.dataset.acao === 'ver-comunidade'));

        area.innerHTML = `<div class="gr-vazio gr-vazio--pagina"><i class="fas fa-spinner fa-spin"></i><p>Buscando pergaminhos na biblioteca central…</p></div>`;
        try {
            const snap = await getDocs(query(collection(db, COLLECTION_HISTORIAS), where('isPublic', '==', true)));
            const uid = uidAtual();
            const docs = snap.docs.map(d => normalizarCampanha({ id: d.id, ...d.data() }))
                .sort((a, b) => (a.nomeCampanha || '').localeCompare(b.nomeCampanha || ''));
            historiasState.tabelas.__comunidade = docs;

            if (!docs.length) {
                area.innerHTML = `<div class="gr-vazio gr-vazio--pagina"><i class="fas fa-globe"></i><h3>Biblioteca vazia</h3><p>Nenhuma campanha foi compartilhada publicamente ainda.</p></div>`;
                return;
            }
            area.innerHTML = `
                <h2 class="gr-comunidade__titulo"><i class="fas fa-globe"></i> Acervo de campanhas públicas</h2>
                <div class="gr-comunidade__grade">
                    ${docs.map(c => {
                        const nCaps = c.capitulos.length;
                        const nCenas = c.capitulos.reduce((s, cap) => s + cap.notas.length, 0);
                        const primeira = c.capitulos.flatMap(cap => cap.notas).find(n => (n.conteudo || '').trim());
                        const previa = c.sinopse || (primeira ? primeira.conteudo.slice(0, 160) + (primeira.conteudo.length > 160 ? '…' : '') : 'Sem sinopse.');
                        const quando = dataFormatada(c.atualizadoEm);
                        return `
                        <div class="gr-livro-card" style="--gr-cor:${corValida(c.cor)}">
                            <div class="gr-livro-card__capa">
                                <h3>${escapeHTML(c.nomeCampanha || 'Sem nome')}</h3>
                                ${c.idMestre === uid ? '<span class="gr-livro-card__selo">Sua autoria</span>' : ''}
                            </div>
                            <p class="gr-livro-card__previa">${escapeHTML(previa)}</p>
                            <div class="gr-livro-card__meta">${nCaps} capítulo(s) · ${nCenas} cena(s)${quando ? ' · ' + escapeHTML(quando) : ''}</div>
                            <div class="gr-livro-card__acoes">
                                <button type="button" class="gr-btn gr-btn--mini" data-acao="comunidade-ler" data-id="${escapeHTML(c.id)}"><i class="fas fa-glasses"></i> Ler</button>
                                <button type="button" class="gr-btn gr-btn--mini gr-btn--primario" data-acao="comunidade-copiar" data-id="${escapeHTML(c.id)}" title="Copiar para minha estante"><i class="fas fa-copy"></i> Copiar</button>
                            </div>
                        </div>`;
                    }).join('')}
                </div>`;
        } catch (e) {
            console.error('[Histórias] Erro ao carregar comunidade', e);
            area.innerHTML = `<div class="gr-vazio gr-vazio--pagina"><i class="fas fa-exclamation-triangle"></i><p>Erro ao carregar a biblioteca de histórias.</p></div>`;
        }
    },

    lerCampanhaComunidade: function (id) {
        const camp = (historiasState.tabelas.__comunidade || []).find(c => c.id === id);
        if (!camp) return;
        const corpo = camp.capitulos.map((cap, i) => `
            <section class="gr-folha gr-folha--leitura gr-folha--livro" style="--gr-cor:${corValida(camp.cor)}">
                <div class="gr-folha__cabecalho">
                    <div class="gr-folha__capinfo">
                        <span class="gr-folha__sobre">Capítulo ${i + 1}</span>
                        <h2 class="gr-folha__titulo">${escapeHTML(cap.titulo || 'Capítulo')}</h2>
                    </div>
                </div>
                <div class="gr-folha__cenas">${cap.notas.map((n, j) => htmlCenaLeitura(n, j, cap)).join('') || '<div class="gr-vazio">Capítulo em branco.</div>'}</div>
            </section>`).join('');
        abrirModal(`
            <div class="gr-livro-leitura custom-scroll" style="--gr-cor:${corValida(camp.cor)}">
                <header class="gr-livro-leitura__capa">
                    <h2>${escapeHTML(camp.nomeCampanha || 'Sem nome')}</h2>
                    ${camp.sinopse ? `<p>${escapeHTML(camp.sinopse)}</p>` : ''}
                </header>
                ${corpo}
            </div>
            <div class="gr-modal__acoes gr-modal__acoes--fixa">
                <button type="button" class="gr-btn gr-btn--primario" data-acao="comunidade-copiar" data-id="${escapeHTML(camp.id)}"><i class="fas fa-copy"></i> Copiar para minha estante</button>
            </div>
        `, 'gr-modal__caixa--leitura');
    },

    duplicarCampanhaComunidade: async function (idOriginal) {
        const uid = uidAtual();
        if (!uid) return alert('Usuário não identificado.');
        try {
            const snap = await getDoc(doc(db, COLLECTION_HISTORIAS, idOriginal));
            if (!snap.exists()) return alert('Campanha original não encontrada.');
            const original = snap.data();
            const novoNome = prompt('Nome da sua cópia desta campanha:', `${original.nomeCampanha} (minha versão)`);
            if (!novoNome || !novoNome.trim()) return;

            const copia = normalizarCampanha({
                ...JSON.parse(JSON.stringify({ capitulos: original.capitulos || [], sinopse: original.sinopse || '', cor: original.cor })),
                idMestre: uid,
                nomeCampanha: novoNome.trim(),
                isPublic: false,
                dataCriacao: serverTimestamp()
            });
            const ref = doc(collection(db, COLLECTION_HISTORIAS));
            const { id, ...dados } = copia;
            await setDoc(ref, dados);
            copia.id = ref.id;
            historiasState.campanhas.push(copia);
            fecharModal();
            this.selecionarCampanha(copia.id);
        } catch (e) {
            console.error('[Histórias] Erro ao duplicar', e);
            alert('Ocorreu um erro ao copiar a campanha.');
        }
    }
};

function sincronizarVinculosLegados(nota) {
    nota.vinculos.npc = nota.vinculos.lista.find(v => v.tipo === 'npc')?.id || '';
    nota.vinculos.monstro = nota.vinculos.lista.find(v => v.tipo === 'monstro')?.id || '';
}
