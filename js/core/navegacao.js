// ARQUIVO: js/core/navegacao.js
// Casca de navegação do site (desktop): barra lateral ÚNICA com seções em sanfona
// (Início, O Mundo, Manual, Minha Ficha, Ao Jogador, Ao Mestre, Painel Admin,
// Atualizações), modo "trilho" recolhido (só ícones), gaveta do personagem à direita
// e breadcrumb no topo. Tudo derivado de js/core/rotas.js — nada de HTML por tela aqui.
//
// Estado persistido (localStorage):
//   kz-nav-recolhida   '1' = sidebar só com ícones
//   kz-nav-secoes      JSON { [grupo]: true|false } seções abertas
//   kz-gaveta          'auto' | 'aberta' | 'fechada'  (auto = aberta nas telas da ficha)
import { MENUS, rotaPorId, podeAcessar, grupoDoTopo } from './rotas.js';
import { globalState } from './state.js';
import { escapeHTML } from './utils.js';

/** Ordem e aparência das seções da sidebar. `grupo` é a chave em MENUS. */
const SECOES = [
    { grupo: 'Início',          rotulo: 'Início',          icone: 'fa-house',        semCabecalho: true },
    { grupo: 'O Mundo',         rotulo: 'O Mundo',         icone: 'fa-globe' },
    { grupo: 'Manual e Regras', rotulo: 'Manual e Regras', icone: 'fa-book-open' },
    { grupo: 'Ficha',           rotulo: 'Minha Ficha',     icone: 'fa-id-card',      precisaPersonagem: true },
    { grupo: 'Ao Jogador',      rotulo: 'Ao Jogador',      icone: 'fa-user-shield',  excluir: ['painel-fichas'] },
    { grupo: 'Ao Mestre',       rotulo: 'Ao Mestre',       icone: 'fa-crown',        tom: 'mestre' },
    { grupo: 'Painel Admin',    rotulo: 'Painel Admin',    icone: 'fa-screwdriver-wrench', tom: 'admin' },
    { grupo: 'Atualizações',    rotulo: 'Atualizações',    icone: 'fa-bullhorn',     semCabecalho: true }
];

let navegarFn = null;
let secoesAbertas = {};
let els = {};
let listenersLigados = false;

const contexto = () => ({ papel: globalState.userRole, isAdmin: globalState.isAdmin });

function lerJSON(chave, padrao) {
    try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; }
}

// ---- Tema claro / escuro ------------------------------------------------------
// O atributo html[data-tema] já é aplicado no <head> (index.html) antes da pintura;
// aqui só alternamos e sincronizamos os botões (login e topo).
export function temaAtual() { return document.documentElement.getAttribute('data-tema') === 'claro' ? 'claro' : 'escuro'; }

export function definirTema(tema) {
    const t = tema === 'claro' ? 'claro' : 'escuro';
    document.documentElement.setAttribute('data-tema', t);
    try { localStorage.setItem('kz-tema', t); } catch { /* sem storage */ }
    document.querySelectorAll('[data-kz-tema-toggle]').forEach(btn => {
        const i = btn.querySelector('i');
        if (i) i.className = t === 'claro' ? 'fas fa-moon' : 'fas fa-sun';
        btn.title = t === 'claro' ? 'Mudar para o tema escuro' : 'Mudar para o tema claro';
    });
    document.dispatchEvent(new CustomEvent('kz:tema', { detail: { tema: t } }));
}

export function ligarBotoesDeTema() {
    document.querySelectorAll('#kz-btn-tema, #kz-btn-tema-login').forEach(btn => {
        if (btn.dataset.kzTemaToggle) return;
        btn.dataset.kzTemaToggle = '1';
        btn.addEventListener('click', () => definirTema(temaAtual() === 'claro' ? 'escuro' : 'claro'));
    });
    definirTema(temaAtual());
}

/** Monta (ou remonta — ex.: após o papel do usuário ser conhecido) a sidebar inteira. */
export function montarNavegacao({ navegar }) {
    navegarFn = navegar;
    els = {
        sidebar: document.getElementById('kz-sidebar'),
        nav: document.getElementById('kz-sidebar-nav'),
        backdrop: document.getElementById('kz-backdrop'),
        gaveta: document.getElementById('main-sidebar'),
        breadcrumb: document.getElementById('kz-breadcrumb'),
        btnMenu: document.getElementById('kz-btn-menu'),
        btnRecolher: document.getElementById('kz-btn-recolher'),
        btnPersonagem: document.getElementById('kz-btn-personagem'),
        btnFecharGaveta: document.getElementById('kz-btn-fechar-gaveta')
    };
    if (!els.nav) return;

    secoesAbertas = lerJSON('kz-nav-secoes', {});
    document.body.classList.toggle('kz-nav-recolhida', localStorage.getItem('kz-nav-recolhida') === '1');
    renderizarSidebar();
    ligarListeners();
}

function renderizarSidebar() {
    const ctx = contexto();
    const ativa = window.rotaAtualId?.();
    let html = '';

    for (const sec of SECOES) {
        const ids = (MENUS[sec.grupo] || []).filter(id => !(sec.excluir || []).includes(id));
        const rotas = ids.map(rotaPorId).filter(r => r && !r.oculta && podeAcessar(r, ctx).ok);
        if (rotas.length === 0) continue;

        const tom = sec.tom ? ` kz-sec--${sec.tom}` : '';
        if (sec.semCabecalho) {
            html += `<div class="kz-sec kz-sec--solta${tom}">${rotas.map(r => itemHtml(r, ativa)).join('')}</div>`;
            continue;
        }
        const contemAtiva = rotas.some(r => r.id === ativa);
        const aberta = contemAtiva || secoesAbertas[sec.grupo] === true;
        html += `
            <div class="kz-sec${tom} ${aberta ? 'kz-sec--aberta' : ''}" data-grupo="${escapeHTML(sec.grupo)}">
                <button type="button" class="kz-sec__cab" aria-expanded="${aberta}" title="${escapeHTML(sec.rotulo)}">
                    <i class="fas ${sec.icone} kz-sec__icone"></i>
                    <span class="kz-sec__rotulo">${escapeHTML(sec.rotulo)}</span>
                    <i class="fas fa-chevron-down kz-sec__seta"></i>
                </button>
                <div class="kz-sec__itens">${rotas.map(r => itemHtml(r, ativa)).join('')}</div>
            </div>`;
    }
    els.nav.innerHTML = html;
}

function itemHtml(rota, ativa) {
    const ehAtiva = rota.id === ativa;
    return `<a href="${escapeHTML(rota.path)}" class="kz-item ${ehAtiva ? 'kz-item--ativo' : ''}" data-rota="${escapeHTML(rota.id)}" title="${escapeHTML(rota.label)}" ${ehAtiva ? 'aria-current="page"' : ''}>
        <i class="fas ${escapeHTML(rota.icone)} kz-item__icone"></i>
        <span class="kz-item__rotulo">${escapeHTML(rota.label)}</span>
    </a>`;
}

function ligarListeners() {
    if (listenersLigados) return;
    listenersLigados = true;

    // Cliques na sidebar: seção (abre/fecha) ou item (navega)
    els.nav.addEventListener('click', (e) => {
        const cab = e.target.closest('.kz-sec__cab');
        if (cab) {
            const sec = cab.closest('.kz-sec');
            // No modo trilho, clicar na seção expande a sidebar para mostrar os itens
            if (document.body.classList.contains('kz-nav-recolhida')) {
                definirRecolhida(false);
                abrirSecao(sec.dataset.grupo, true);
                return;
            }
            abrirSecao(sec.dataset.grupo, !sec.classList.contains('kz-sec--aberta'));
            return;
        }
        const item = e.target.closest('.kz-item');
        if (item) {
            e.preventDefault();
            navegarFn?.(item.dataset.rota);
            fecharSidebarMovel();
        }
    });

    // Links da marca e qualquer <a data-rota> fora da sidebar
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-rota]');
        if (!a || a.closest('#kz-sidebar-nav')) return;
        e.preventDefault();
        navegarFn?.(a.dataset.rota);
    });

    els.btnRecolher?.addEventListener('click', () => definirRecolhida(!document.body.classList.contains('kz-nav-recolhida')));
    // Botão ☰ do topo: no desktop recolhe/expande a sidebar (trilho de ícones);
    // em telas estreitas abre/fecha a sidebar sobreposta.
    els.btnMenu?.addEventListener('click', () => {
        if (window.innerWidth >= 1024) {
            definirRecolhida(!document.body.classList.contains('kz-nav-recolhida'));
            return;
        }
        const aberta = document.body.classList.toggle('kz-nav-movel-aberta');
        els.backdrop?.classList.toggle('hidden', !aberta);
    });
    els.backdrop?.addEventListener('click', () => { fecharSidebarMovel(); fecharGaveta(true); });

    els.btnPersonagem?.addEventListener('click', () => alternarGaveta());
    els.btnFecharGaveta?.addEventListener('click', () => fecharGaveta(true));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('kz-paleta')?.classList.contains('hidden')) return;
        if (e.key === 'Escape') { fecharSidebarMovel(); if (window.innerWidth < 1280) fecharGaveta(true); }
    });
}

function abrirSecao(grupo, aberta) {
    const sec = els.nav.querySelector(`.kz-sec[data-grupo="${CSS.escape(grupo)}"]`);
    if (!sec) return;
    sec.classList.toggle('kz-sec--aberta', aberta);
    sec.querySelector('.kz-sec__cab')?.setAttribute('aria-expanded', String(aberta));
    secoesAbertas[grupo] = aberta;
    localStorage.setItem('kz-nav-secoes', JSON.stringify(secoesAbertas));
}

function definirRecolhida(recolhida) {
    document.body.classList.toggle('kz-nav-recolhida', recolhida);
    localStorage.setItem('kz-nav-recolhida', recolhida ? '1' : '0');
}

function fecharSidebarMovel() {
    document.body.classList.remove('kz-nav-movel-aberta');
    els.backdrop?.classList.add('hidden');
}

// ---- Gaveta do personagem (coluna direita) --------------------------------
function preferenciaGaveta() { return localStorage.getItem('kz-gaveta') || 'auto'; }

export function abrirGaveta(manual = false) {
    document.body.classList.add('kz-gaveta-aberta');
    if (manual) localStorage.setItem('kz-gaveta', 'aberta');
    if (window.innerWidth < 1280) els.backdrop?.classList.remove('hidden');
    els.btnPersonagem?.setAttribute('aria-expanded', 'true');
}
export function fecharGaveta(manual = false) {
    document.body.classList.remove('kz-gaveta-aberta');
    if (manual) localStorage.setItem('kz-gaveta', 'fechada');
    if (!document.body.classList.contains('kz-nav-movel-aberta')) els.backdrop?.classList.add('hidden');
    els.btnPersonagem?.setAttribute('aria-expanded', 'false');
}
function alternarGaveta() {
    if (document.body.classList.contains('kz-gaveta-aberta')) fecharGaveta(true); else abrirGaveta(true);
}

/** Decide a gaveta para a rota: 'auto' abre nas telas da ficha e fecha nas demais. */
function ajustarGavetaParaRota(rota) {
    const pref = preferenciaGaveta();
    const ehFicha = rota.grupo === 'Ficha';
    if (pref === 'aberta') { if (rota.layout !== 'inicio') abrirGaveta(); else fecharGaveta(); return; }
    if (pref === 'fechada') { fecharGaveta(); return; }
    if (ehFicha && window.innerWidth >= 1280) abrirGaveta(); else fecharGaveta();
}

// ---- Sincronização com a rota -----------------------------------------------
/** Chamado pelo roteador a cada navegação. */
export function marcarRotaAtiva(rota) {
    if (!els.nav) return;
    els.nav.querySelectorAll('.kz-item').forEach(a => {
        const ativo = a.dataset.rota === rota.id;
        a.classList.toggle('kz-item--ativo', ativo);
        if (ativo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // Abre a seção que contém a rota (sem fechar as outras)
    const item = els.nav.querySelector(`.kz-item[data-rota="${CSS.escape(rota.id)}"]`);
    const sec = item?.closest('.kz-sec[data-grupo]');
    if (sec && !sec.classList.contains('kz-sec--aberta')) abrirSecao(sec.dataset.grupo, true);
    item?.scrollIntoView?.({ block: 'nearest' });

    // Breadcrumb
    if (els.breadcrumb) {
        const grupo = rota.grupo === 'Ficha' ? 'Minha Ficha' : grupoDoTopo(rota);
        const tom = rota.papel === 'admin' ? 'kz-breadcrumb--admin' : (rota.papel === 'mestre' ? 'kz-breadcrumb--mestre' : '');
        els.breadcrumb.className = `kz-breadcrumb ${tom}`;
        els.breadcrumb.innerHTML = rota.id === 'inicio'
            ? `<span class="kz-breadcrumb__atual">Início</span>`
            : `<span class="kz-breadcrumb__grupo">${escapeHTML(grupo)}</span><i class="fas fa-chevron-right"></i><span class="kz-breadcrumb__atual">${escapeHTML(rota.label)}</span>`;
    }

    ajustarGavetaParaRota(rota);
}

/** Remonta a sidebar (ex.: papel mudou após o login, ou personagem selecionado). */
export function atualizarNavegacao() {
    if (!els.nav) return;
    renderizarSidebar();
    const id = window.rotaAtualId?.();
    const rota = rotaPorId(id);
    if (rota) marcarRotaAtiva(rota);
}

/** Atualiza o botão do personagem no topo (nome + foto). */
export function atualizarBotaoPersonagem() {
    const nome = document.getElementById('kz-persona-nome');
    const img = document.getElementById('kz-persona-img');
    const d = globalState.selectedCharacterData;
    const ficha = d?.ficha;
    if (nome) nome.textContent = ficha?.nome || 'Personagem';
    if (img) {
        const key = ficha?.imagemPrincipal;
        img.src = (key && ficha?.imageUrls?.[key]) ? ficha.imageUrls[key] : 'https://placehold.co/80x80/1c1916/d4af37?text=%20';
    }
}
