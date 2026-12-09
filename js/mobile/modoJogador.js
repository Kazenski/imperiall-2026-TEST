// ARQUIVO: js/mobile/modoJogador.js
// "Modo jogador" (celular): um shell sobre a MESMA página que mostra só a ficha do
// personagem logado — aba Início (a coluna lateral de hoje: personagem, HP/MP, Hub/chat,
// dados, horário) + as abas de "Ao Jogador → Ficha de personagem" numa barra inferior
// rolável. Nada do Mestre/Admin/O Mundo aparece aqui.
//
// Não duplica lógica: as abas continuam sendo renderizadas por window.showTab nos mesmos
// containers; o que muda é o layout (style.css, regras sob `body.modo-jogador`).
// Só é ativado depois do login e SÓ por escolha do usuário (botão "Modo jogador" no
// topo ou ?modo=jogador) — nunca pelo tamanho da tela: por padrão, mesmo no celular,
// abre a versão completa. Preferência em localStorage: kz-modo-jogador = 'celular' | 'site'.
import { globalState } from '../core/state.js';
import { escapeHTML } from '../core/utils.js';

const CHAVE = 'kz-modo-jogador';
// Abas da ficha que NÃO vão para o celular. A Arena entra em "modo leve" (js/tabs/arena.js):
// o jogador acompanha o tabuleiro em tempo real e se move; ataques ficam no site completo.
const EXCLUIDAS = new Set([]);
const INICIO = { id: 'inicio-jogador', icon: 'fa-house', label: 'Início' };

let abas = [];          // [{ id, icon, label }]
let ativo = false;
let abaAtual = null;
let els = {};

export function iniciarModoJogador(fichaTabs) {
    abas = [INICIO, ...fichaTabs.filter(t => !EXCLUIDAS.has(t.id)).map(t => ({ id: t.id, icon: t.icon, label: t.label }))];
    const params = new URLSearchParams(location.search);
    if (params.get('modo') === 'jogador') localStorage.setItem(CHAVE, 'celular');
    if (params.get('modo') === 'site') localStorage.setItem(CHAVE, 'site');
    document.getElementById('btn-modo-jogador')?.addEventListener('click', () => ativar());

    window.modoJogadorAPI = { ativar, sair, abrir, ativo: () => ativo };
}

/** Chamado no fim do login: só reabre o modo jogador se o usuário o escolheu antes
 *  (botão "Modo jogador" ou ?modo=jogador). Nunca força pelo tamanho da tela:
 *  por padrão, mesmo no celular, abre a versão completa do site. */
export function restaurarModoJogador() {
    if (localStorage.getItem(CHAVE) === 'celular') {
        ativar();
        return true;
    }
    return false;
}

function ativar() {
    if (ativo) return;
    if (!globalState.currentUser) return;
    localStorage.setItem(CHAVE, 'celular');
    ativo = true;
    // Limpa estados da casca de desktop (gaveta aberta, menu móvel, fundo escurecido)
    document.body.classList.remove('kz-gaveta-aberta', 'kz-nav-movel-aberta');
    document.getElementById('kz-backdrop')?.classList.add('hidden');
    document.body.classList.add('modo-jogador');
    montarShell();
    abrir(INICIO.id);
}

function sair() {
    localStorage.setItem(CHAVE, 'site');
    // Recarrega para o desktop voltar exatamente ao estado padrão (menus, paddings, abas).
    localStorage.setItem('ultimoMenuAcessado', 'Ficha');
    location.replace(location.pathname);
}

function montarShell() {
    const app = document.getElementById('app-view');
    if (!app || document.getElementById('mj-header')) return;

    const header = document.createElement('header');
    header.id = 'mj-header';
    header.innerHTML = `
        <div class="mj-header__marca"><i class="fas fa-dragon"></i> Imperiall</div>
        <div id="mj-header-char" class="mj-header__char"></div>
        <button type="button" class="mj-header__btn" id="mj-btn-site" title="Abrir o site completo"><i class="fas fa-desktop"></i></button>
        <button type="button" class="mj-header__btn mj-header__btn--sair" id="mj-btn-sair" title="Sair"><i class="fas fa-right-from-bracket"></i></button>`;
    app.insertBefore(header, app.firstChild);

    const nav = document.createElement('nav');
    nav.id = 'mj-nav';
    nav.setAttribute('aria-label', 'Abas da ficha');
    nav.innerHTML = abas.map(a => `
        <button type="button" class="mj-nav__btn" data-mj-tab="${escapeHTML(a.id)}" title="${escapeHTML(a.label)}">
            <i class="fas ${escapeHTML(a.icon)}"></i><span>${escapeHTML(a.label)}</span>
        </button>`).join('');
    app.appendChild(nav);

    els = { header, nav, char: header.querySelector('#mj-header-char') };

    // Horário mundial (relógio/estação/lua) mora na nav do desktop: no celular vai para o fim do Início.
    const widget = document.getElementById('header-world-widget');
    const sidebar = document.getElementById('main-sidebar');
    if (widget && sidebar) {
        const caixa = document.createElement('div');
        caixa.id = 'mj-world';
        caixa.innerHTML = '<div class="mj-world__titulo"><i class="fas fa-clock"></i> Horário mundial</div>';
        caixa.appendChild(widget);
        sidebar.appendChild(caixa);
    }

    nav.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-mj-tab]');
        if (btn) abrir(btn.dataset.mjTab);
    });
    header.querySelector('#mj-btn-site').addEventListener('click', () => {
        if (confirm('Abrir o site completo (versão para computador)?')) sair();
    });
    header.querySelector('#mj-btn-sair').addEventListener('click', () => document.getElementById('btn-logout')?.click());

    // Nome do personagem no cabeçalho: atualiza quando o personagem muda (evento disparado
    // por updateGlobalBars no main.js) e, por segurança, num intervalo lento.
    document.getElementById('character-select')?.addEventListener('change', atualizarCabecalho);
    document.addEventListener('kz:personagem', atualizarCabecalho);
    setInterval(atualizarCabecalho, 4000);
    atualizarCabecalho();

    // No celular o painel de detalhes fica ABAIXO da grade: ao tocar num item,
    // habilidade, slot de equipamento ou vínculo (pet), rola até ele.
    const PAINEIS = [
        ['#inventory-grid', '#right-panel-wrapper'],
        ['#grid-learned, #grid-possible', '#right-skill-panel'],
        ['#doll-grid-left, #doll-grid-right', '#equip-selector-panel'],
        ['#pet-list-container', '#pet-details-container'],
    ];
    document.getElementById('content-container')?.addEventListener('click', (e) => {
        if (!ativo) return;
        for (const [grade, painel] of PAINEIS) {
            if (!e.target.closest(grade)) continue;
            setTimeout(() => {
                const el = document.querySelector(painel);
                if (el && !el.classList.contains('hidden')) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 180);
            return;
        }
    });
}

function atualizarCabecalho() {
    if (!els.char) return;
    // selectedCharacterData é { ficha, raca, classe… }: o nome está em ficha.nome
    // (antes lia d.nome e o cabeçalho ficava sempre em "Escolha um personagem").
    const d = globalState.selectedCharacterData;
    const nome = d?.ficha?.nome || d?.nome || '';
    const txt = nome ? nome : 'Escolha um personagem';
    if (els.char.textContent !== txt) els.char.textContent = txt;
}

function abrir(tabId) {
    if (!ativo) return;
    abaAtual = tabId;
    const ehInicio = tabId === INICIO.id;
    document.body.classList.toggle('mj-inicio', ehInicio);

    els.nav?.querySelectorAll('[data-mj-tab]').forEach(b => b.classList.toggle('mj-nav__btn--ativo', b.dataset.mjTab === tabId));
    els.nav?.querySelector(`[data-mj-tab="${CSS.escape(tabId)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });

    if (ehInicio) {
        localStorage.setItem('ultimaAbaAcessada', 'painel-fichas');
        return;
    }
    if (!globalState.selectedCharacterId) {
        alert('Escolha um personagem na aba Início primeiro.');
        abrir(INICIO.id);
        return;
    }
    // Garante o contexto da Ficha (popula o sub-menu, que fica oculto) e renderiza a aba.
    if (localStorage.getItem('ultimoMenuAcessado') !== 'Ficha') window.openFichaPersonagemMenu(false);
    window.showTab(tabId);
    const cont = document.getElementById('content-container');
    if (cont) cont.scrollTop = 0;
}
