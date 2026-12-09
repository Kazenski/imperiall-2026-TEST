// ARQUIVO: js/core/vitrine.js
// "Vitrine": padrão único para páginas que listam coisas (Deuses, NPCs, Bestiário, Raças,
// Classes, Subclasses…). Sem seletor: carrega a lista completa em grade de cartões iguais
// (imagem 3:4 com foco no topo, selo do grupo, nome, até 3 atributos), com busca e chips de
// grupo; clicar abre o DETALHE no mesmo lugar (← Voltar, Copiar link, anterior/próximo),
// com cabeçalho padronizado (imagem, nome, selo, atributos) + seções específicas da página.
// A URL acompanha (/mundo/deuses/<id>) via window.definirParametroDaRota.
//
// Uso:
//   renderVitrine(container, {
//     chave: 'deuses', titulo, subtitulo, icone, tom: 'amber'|'red'|'purple'|'sky'|'emerald',
//     itens: [{ id, nome, imagem, tag, grupo, stats: [{ icone, cor, rotulo, valor }], busca }],
//     grupos: [{ valor, rotulo }],           // chips (opcional; derivado de `grupo` se omitido)
//     detalhe: (item) => html,                // seções abaixo do cabeçalho padrão
//     idInicial, vazio, formato: 'retrato'|'quadrado'
//   })
import { escapeHTML } from './utils.js';

const PLACEHOLDER = 'https://placehold.co/600x800/26211d/a89f93?text=Sem+Imagem';
const normalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Caixa de atributo padrão (também exportada para as páginas montarem seções próprias). */
export function statHtml({ icone, cor = 'text-amber-400', rotulo, valor }) {
    return `
        <div class="kz-stat">
            <i class="fas ${escapeHTML(icone)} ${escapeHTML(cor)}"></i>
            <div class="kz-stat__texto">
                <span class="kz-stat__rotulo">${escapeHTML(rotulo)}</span>
                <span class="kz-stat__valor">${escapeHTML(String(valor ?? 0))}</span>
            </div>
        </div>`;
}

/** Seção de texto longo com "Ler mais". */
export function secaoTexto(titulo, texto, icone = 'fa-scroll', opcoes = {}) {
    const conteudo = (texto && String(texto).trim()) ? escapeHTML(texto) : `<i class="text-slate-500">${escapeHTML(opcoes.vazio || 'Nenhuma informação registrada.')}</i>`;
    const longo = (texto || '').length > 420;
    const id = `kzv-${Math.random().toString(36).slice(2, 9)}`;
    return `
        <section class="kz-secao ${opcoes.classe || ''}">
            <h3 class="kz-secao__titulo"><i class="fas ${escapeHTML(icone)}"></i> ${escapeHTML(titulo)}</h3>
            <div id="${id}" class="kz-secao__corpo ${longo ? 'kz-secao__corpo--recolhido' : ''}">
                <p>${conteudo}</p>
            </div>
            ${longo ? `<button type="button" class="kz-secao__mais" onclick="window.kzVitrine.alternar('${id}', this)">Ler mais <i class="fas fa-chevron-down"></i></button>` : ''}
        </section>`;
}

/** Caixa de destaque (ex.: "Dádiva racial", restrições). tom: 'amber' | 'red' | 'sky' | 'emerald' | 'purple' */
export function caixaDestaque(titulo, texto, icone = 'fa-star', tom = 'amber', opcoes = {}) {
    const vazio = !texto || !String(texto).trim();
    if (vazio && !opcoes.vazio) return '';
    return `
        <section class="kz-destaque-caixa kz-destaque-caixa--${escapeHTML(tom)} ${opcoes.classe || ''}">
            <h3 class="kz-secao__titulo"><i class="fas ${escapeHTML(icone)}"></i> ${escapeHTML(titulo)}</h3>
            <p>${vazio ? `<i class="text-slate-500">${escapeHTML(opcoes.vazio)}</i>` : escapeHTML(texto)}</p>
        </section>`;
}

/** Lista de etiquetas (chips simples). */
export function etiquetas(lista, tom = 'slate') {
    if (!lista || lista.length === 0) return '<span class="text-slate-500 italic text-sm">Nenhum registro.</span>';
    return `<div class="kz-etiquetas">${lista.map(t => `<span class="kz-etiqueta kz-etiqueta--${escapeHTML(tom)}">${escapeHTML(t)}</span>`).join('')}</div>`;
}

export function renderVitrine(container, cfg) {
    if (!container) return null;
    const estado = {
        itens: cfg.itens || [],
        termo: '',
        grupo: '',
        atual: null
    };
    const grupos = cfg.grupos || derivarGrupos(estado.itens);
    const tom = cfg.tom || 'amber';
    const formato = cfg.formato || 'retrato';

    container.innerHTML = `
        <div class="kz-vitrine kz-vitrine--${escapeHTML(tom)} animate-fade-in" data-chave="${escapeHTML(cfg.chave || 'vitrine')}">
            <header class="kz-vitrine__cab">
                <h1 class="kz-vitrine__titulo"><i class="fas ${escapeHTML(cfg.icone || 'fa-book')}"></i> ${escapeHTML(cfg.titulo || '')}</h1>
                ${cfg.subtitulo ? `<p class="kz-vitrine__sub">${escapeHTML(cfg.subtitulo)}</p>` : ''}
            </header>

            <div class="kz-vitrine__lista">
                <div class="kz-vitrine__barra">
                    <label class="kz-vitrine__busca">
                        <i class="fas fa-search"></i>
                        <input type="search" placeholder="${escapeHTML(cfg.placeholderBusca || 'Buscar pelo nome…')}" autocomplete="off">
                        <span class="kz-vitrine__contador"></span>
                    </label>
                    ${grupos.length > 1 ? `<div class="kz-chips" role="tablist">
                        <button type="button" class="kz-chip kz-chip--ativo" data-grupo="">Todos</button>
                        ${grupos.map(g => `<button type="button" class="kz-chip" data-grupo="${escapeHTML(g.valor)}">${escapeHTML(g.rotulo)}</button>`).join('')}
                    </div>` : ''}
                </div>
                <div class="kz-vitrine__grade kz-vitrine__grade--${escapeHTML(formato)}"></div>
            </div>

            <div class="kz-vitrine__detalhe hidden"></div>
        </div>`;

    const raiz = container.querySelector('.kz-vitrine');
    const els = {
        lista: raiz.querySelector('.kz-vitrine__lista'),
        grade: raiz.querySelector('.kz-vitrine__grade'),
        busca: raiz.querySelector('.kz-vitrine__busca input'),
        contador: raiz.querySelector('.kz-vitrine__contador'),
        chips: raiz.querySelector('.kz-chips'),
        detalhe: raiz.querySelector('.kz-vitrine__detalhe')
    };

    const filtrados = () => {
        const t = normalizar(estado.termo.trim());
        return estado.itens.filter(it => {
            if (estado.grupo && String(it.grupo || '') !== estado.grupo) return false;
            if (!t) return true;
            return normalizar(`${it.nome} ${it.tag || ''} ${it.grupo || ''} ${it.busca || ''}`).includes(t);
        });
    };

    function pintarGrade() {
        const lista = filtrados();
        els.contador.textContent = `${lista.length} de ${estado.itens.length}`;
        if (lista.length === 0) {
            els.grade.innerHTML = `<div class="kz-vitrine__vazio"><i class="fas fa-wind"></i><p>${escapeHTML(cfg.vazio || 'Nada encontrado com esses filtros.')}</p></div>`;
            return;
        }
        els.grade.innerHTML = lista.map(it => `
            <a href="#" class="kz-cartao" data-id="${escapeHTML(it.id)}" title="${escapeHTML(it.nome)}">
                <div class="kz-cartao__img">
                    <img src="${escapeHTML(it.imagem || PLACEHOLDER)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
                    ${it.tag ? `<span class="kz-cartao__tag">${escapeHTML(it.tag)}</span>` : ''}
                </div>
                <div class="kz-cartao__corpo">
                    <h3 class="kz-cartao__nome">${escapeHTML(it.nome)}</h3>
                    ${it.stats?.length ? `<div class="kz-cartao__stats">${it.stats.slice(0, 3).map(s => `<span title="${escapeHTML(s.rotulo)}"><i class="fas ${escapeHTML(s.icone)} ${escapeHTML(s.cor || '')}"></i> ${escapeHTML(String(s.valor ?? 0))}</span>`).join('')}</div>` : ''}
                </div>
            </a>`).join('');
    }

    function abrir(id, { rolar = true } = {}) {
        const item = estado.itens.find(i => i.id === id);
        if (!item) return false;
        estado.atual = id;
        const lista = filtrados();
        const pos = lista.findIndex(i => i.id === id);
        const anterior = pos > 0 ? lista[pos - 1] : null;
        const proximo = pos >= 0 && pos < lista.length - 1 ? lista[pos + 1] : null;

        els.detalhe.innerHTML = `
            <div class="kz-detalhe animate-fade-in">
                <div class="kz-detalhe__acoes">
                    <button type="button" class="kz-detalhe__voltar" data-acao="voltar"><i class="fas fa-arrow-left"></i> Voltar à lista</button>
                    <div class="kz-detalhe__nav">
                        <button type="button" class="kz-link-btn" onclick="window.copiarLinkDaRota(this)" title="Copiar o link desta página"><i class="fas fa-link"></i> Copiar link</button>
                        <button type="button" class="kz-detalhe__seta" data-acao="ir" data-id="${anterior ? escapeHTML(anterior.id) : ''}" ${anterior ? '' : 'disabled'} title="${anterior ? escapeHTML(anterior.nome) : ''}"><i class="fas fa-chevron-left"></i></button>
                        <span class="kz-detalhe__pos">${pos + 1} / ${lista.length}</span>
                        <button type="button" class="kz-detalhe__seta" data-acao="ir" data-id="${proximo ? escapeHTML(proximo.id) : ''}" ${proximo ? '' : 'disabled'} title="${proximo ? escapeHTML(proximo.nome) : ''}"><i class="fas fa-chevron-right"></i></button>
                    </div>
                </div>

                <header class="kz-detalhe__cab">
                    <button type="button" class="kz-detalhe__img kz-detalhe__img--${escapeHTML(formato)}" onclick="window.kzVitrine.abrirImagem('${escapeHTML(item.imagem || PLACEHOLDER)}')" title="Ampliar imagem">
                        <img src="${escapeHTML(item.imagem || PLACEHOLDER)}" alt="${escapeHTML(item.nome)}" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
                        <span class="kz-detalhe__lupa"><i class="fas fa-search-plus"></i></span>
                    </button>
                    <div class="kz-detalhe__info">
                        <div class="kz-detalhe__selos">
                            ${item.tag ? `<span class="kz-etiqueta kz-etiqueta--${escapeHTML(tom)}">${escapeHTML(item.tag)}</span>` : ''}
                            ${(item.etiquetas || []).map(e => `<span class="kz-etiqueta kz-etiqueta--slate">${escapeHTML(e)}</span>`).join('')}
                        </div>
                        <h2 class="kz-detalhe__nome">${escapeHTML(item.nome)}</h2>
                        ${item.resumo ? `<p class="kz-detalhe__resumo">${escapeHTML(item.resumo)}</p>` : ''}
                        ${item.stats?.length ? `<div class="kz-detalhe__stats">${item.stats.map(statHtml).join('')}</div>` : ''}
                    </div>
                </header>

                <div class="kz-detalhe__corpo">
                    ${cfg.detalhe ? cfg.detalhe(item) : ''}
                </div>
            </div>`;

        els.lista.classList.add('hidden');
        els.detalhe.classList.remove('hidden');
        window.definirParametroDaRota?.(id);
        if (rolar) (container.closest('#content-container') || container).scrollTo?.({ top: 0, behavior: 'smooth' });
        return true;
    }

    function voltar() {
        estado.atual = null;
        els.detalhe.classList.add('hidden');
        els.lista.classList.remove('hidden');
        window.definirParametroDaRota?.(null);
        pintarGrade();
    }

    // Eventos
    els.busca.addEventListener('input', () => { estado.termo = els.busca.value; pintarGrade(); });
    els.chips?.addEventListener('click', (e) => {
        const chip = e.target.closest('.kz-chip');
        if (!chip) return;
        estado.grupo = chip.dataset.grupo;
        els.chips.querySelectorAll('.kz-chip').forEach(c => c.classList.toggle('kz-chip--ativo', c === chip));
        pintarGrade();
    });
    els.grade.addEventListener('click', (e) => {
        const card = e.target.closest('.kz-cartao');
        if (!card) return;
        e.preventDefault();
        abrir(card.dataset.id);
    });
    els.detalhe.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-acao]');
        if (!btn) return;
        if (btn.dataset.acao === 'voltar') voltar();
        else if (btn.dataset.acao === 'ir' && btn.dataset.id) abrir(btn.dataset.id);
    });

    pintarGrade();
    if (cfg.idInicial) {
        if (!abrir(cfg.idInicial, { rolar: false })) window.definirParametroDaRota?.(null);
    }

    return { abrir, voltar, atualizar(itens) { estado.itens = itens; pintarGrade(); } };
}

function derivarGrupos(itens) {
    const vistos = new Map();
    itens.forEach(it => { if (it.grupo && !vistos.has(it.grupo)) vistos.set(it.grupo, it.grupoRotulo || it.grupo); });
    return [...vistos.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([valor, rotulo]) => ({ valor, rotulo }));
}

// Utilidades globais usadas pelos botões gerados por innerHTML
window.kzVitrine = {
    alternar(id, btn) {
        const corpo = document.getElementById(id);
        if (!corpo) return;
        const aberto = corpo.classList.toggle('kz-secao__corpo--recolhido') === false;
        btn.innerHTML = aberto ? 'Ler menos <i class="fas fa-chevron-up"></i>' : 'Ler mais <i class="fas fa-chevron-down"></i>';
    },
    abrirImagem(url) {
        let modal = document.getElementById('global-image-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'global-image-modal';
            modal.className = 'fixed inset-0 z-[9999] bg-black/95 hidden items-center justify-center p-4 cursor-pointer animate-fade-in';
            modal.onclick = function () { this.classList.add('hidden'); this.classList.remove('flex'); };
            modal.innerHTML = `
                <button class="absolute top-6 right-8 text-slate-300 hover:text-amber-400 text-5xl transition-colors outline-none">&times;</button>
                <img id="global-modal-img" src="" class="max-w-[95vw] max-h-[95vh] object-contain rounded-2xl border-4 border-slate-700 shadow-2xl">`;
            document.body.appendChild(modal);
        }
        const img = document.getElementById('global-modal-img');
        if (img) { img.src = url; modal.classList.remove('hidden'); modal.classList.add('flex'); }
    }
};
