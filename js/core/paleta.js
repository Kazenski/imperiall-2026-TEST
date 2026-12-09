// ARQUIVO: js/core/paleta.js
// Paleta de comandos (Ctrl+K / botão "Buscar"): digita e vai para qualquer tela do site.
// Busca por nome da tela, grupo e caminho, ignorando acentos e maiúsculas. Só lista o que
// o papel atual pode abrir. Preparada para receber outras fontes (NPCs, itens…) na fase D
// via `registrarFonte()`.
import { ROTAS, podeAcessar, grupoDoTopo } from './rotas.js';
import { globalState } from './state.js';
import { escapeHTML } from './utils.js';

let navegarFn = null;
let els = {};
let resultados = [];
let indice = 0;
const fontesExtras = []; // funções (termo) => [{ titulo, subtitulo, icone, acao }]

const normalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function registrarFonte(fn) { fontesExtras.push(fn); }

export function montarPaleta({ navegar }) {
    navegarFn = navegar;
    els = {
        raiz: document.getElementById('kz-paleta'),
        input: document.getElementById('kz-paleta-input'),
        lista: document.getElementById('kz-paleta-lista'),
        btn: document.getElementById('kz-btn-busca')
    };
    if (!els.raiz) return;

    els.btn?.addEventListener('click', abrir);
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrir(); return; }
        if (els.raiz.classList.contains('hidden')) return;
        if (e.key === 'Escape') { e.preventDefault(); fechar(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); mover(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1); }
        else if (e.key === 'Enter') { e.preventDefault(); executar(indice); }
    });
    els.raiz.addEventListener('click', (e) => { if (e.target === els.raiz) fechar(); });
    els.input.addEventListener('input', () => { indice = 0; buscar(els.input.value); });
    els.lista.addEventListener('click', (e) => {
        const li = e.target.closest('[data-indice]');
        if (li) executar(Number(li.dataset.indice));
    });
    els.lista.addEventListener('mousemove', (e) => {
        const li = e.target.closest('[data-indice]');
        if (li && Number(li.dataset.indice) !== indice) { indice = Number(li.dataset.indice); pintar(); }
    });
}

function abrir() {
    if (!els.raiz) return;
    els.raiz.classList.remove('hidden');
    els.input.value = '';
    indice = 0;
    buscar('');
    setTimeout(() => els.input.focus(), 10);
}

function fechar() {
    els.raiz?.classList.add('hidden');
}

function buscar(termo) {
    const t = normalizar(termo.trim());
    const ctx = { papel: globalState.userRole, isAdmin: globalState.isAdmin };
    const telas = ROTAS.filter(r => !r.oculta && podeAcessar(r, ctx).ok);

    const pontuar = (r) => {
        if (!t) return 1;
        const nome = normalizar(r.label), grupo = normalizar(r.grupo === 'Ficha' ? 'minha ficha' : grupoDoTopo(r)), path = normalizar(r.path);
        if (nome.startsWith(t)) return 100;
        if (nome.includes(t)) return 80;
        if (path.includes(t)) return 60;
        if (grupo.includes(t)) return 40;
        // todas as palavras do termo aparecem em algum lugar
        const alvo = `${nome} ${grupo} ${path}`;
        return t.split(/\s+/).every(p => alvo.includes(p)) ? 30 : 0;
    };

    resultados = telas
        .map(r => ({ r, p: pontuar(r) }))
        .filter(x => x.p > 0)
        .sort((a, b) => b.p - a.p || a.r.label.localeCompare(b.r.label))
        .slice(0, t ? 12 : 10)
        .map(({ r }) => ({
            titulo: r.label,
            subtitulo: `${r.grupo === 'Ficha' ? 'Minha Ficha' : grupoDoTopo(r)} · ${r.path}`,
            icone: r.icone,
            tom: r.papel,
            acao: () => navegarFn?.(r.id)
        }));

    for (const fonte of fontesExtras) {
        try { resultados.push(...(fonte(t) || []).slice(0, 6)); } catch (e) { console.warn('[paleta] fonte extra falhou', e); }
    }
    pintar();
}

function pintar() {
    if (resultados.length === 0) {
        els.lista.innerHTML = '<li class="kz-paleta__vazio">Nada encontrado. Tente o nome de uma tela, ex.: "mochila", "deuses", "cad. itens".</li>';
        return;
    }
    els.lista.innerHTML = resultados.map((x, i) => `
        <li class="kz-paleta__item ${i === indice ? 'kz-paleta__item--ativo' : ''} ${x.tom ? `kz-paleta__item--${x.tom}` : ''}" data-indice="${i}" role="option" aria-selected="${i === indice}">
            <i class="fas ${escapeHTML(x.icone || 'fa-circle')}"></i>
            <div class="kz-paleta__texto">
                <div class="kz-paleta__titulo">${escapeHTML(x.titulo)}</div>
                <div class="kz-paleta__sub">${escapeHTML(x.subtitulo || '')}</div>
            </div>
            ${i === indice ? '<kbd>↵</kbd>' : ''}
        </li>`).join('');
    els.lista.querySelector('.kz-paleta__item--ativo')?.scrollIntoView({ block: 'nearest' });
}

function mover(delta) {
    if (resultados.length === 0) return;
    indice = (indice + delta + resultados.length) % resultados.length;
    pintar();
}

function executar(i) {
    const alvo = resultados[i];
    if (!alvo) return;
    fechar();
    alvo.acao?.();
}
