// ARQUIVO: js/oMundo/bestiario.js
// Bestiário: todas as criaturas (cache global rpg_fichasNPCMonstros) em vitrine padrão,
// busca por nome OU por item dropado, chips por faixa de nível, detalhe com drops e lore
// e URL própria (/mundo/bestiario/<id>).
import { globalState } from '../core/state.js';
import { renderVitrine, secaoTexto } from '../core/vitrine.js';
import { escapeHTML } from '../core/utils.js';

const FAIXAS = [
    { valor: '1-10', rotulo: 'Nível 1–10', min: 1, max: 10 },
    { valor: '11-25', rotulo: 'Nível 11–25', min: 11, max: 25 },
    { valor: '26-50', rotulo: 'Nível 26–50', min: 26, max: 50 },
    { valor: '51+', rotulo: 'Nível 51+', min: 51, max: Infinity }
];
const faixaDe = (nivel) => {
    const n = Number(nivel);
    if (!Number.isFinite(n) || n <= 0) return '';
    return FAIXAS.find(f => n >= f.min && n <= f.max)?.valor || '';
};

/** @param {string} [idInicial] criatura vinda da URL (/mundo/bestiario/<id>) */
export function renderBestiarioTab(idInicial) {
    const container = document.getElementById('bestiario-content');
    if (!container) return;

    const mobs = Array.from(globalState.cache.mobs.values()).sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
    const nomeItem = (id) => globalState.cache.itens.get(id)?.nome || '';

    renderVitrine(container, {
        chave: 'bestiario',
        titulo: 'Bestiário Imperial',
        subtitulo: 'Criaturas, seus atributos e onde encontrar seus itens',
        icone: 'fa-dragon',
        tom: 'red',
        formato: 'quadrado',
        placeholderBusca: 'Buscar criatura ou item dropado…',
        idInicial,
        grupos: FAIXAS.filter(f => mobs.some(m => faixaDe(m.levelPersonagemBase) === f.valor)).map(f => ({ valor: f.valor, rotulo: f.rotulo })),
        itens: mobs.map(m => ({
            id: m.id,
            nome: m.nome || 'Criatura',
            imagem: m.imageUrls?.imagem1 || m.imagemUrl || null,
            tag: m.levelPersonagemBase ? `Nível ${m.levelPersonagemBase}` : (m.tipo || 'Criatura'),
            grupo: faixaDe(m.levelPersonagemBase),
            etiquetas: [m.tipo, m.categoria, m.experiencia ? `${m.experiencia} XP` : null].filter(Boolean),
            busca: Object.keys(m.drops || {}).map(nomeItem).join(' '),
            stats: [
                { icone: 'fa-heart', cor: 'text-red-500', rotulo: 'HP', valor: m.hpMaxPersonagemBase },
                { icone: 'fa-star', cor: 'text-blue-400', rotulo: 'MP', valor: m.mpMaxPersonagemBase },
                { icone: 'fa-khanda', cor: 'text-orange-400', rotulo: 'ATK', valor: m.atk_base },
                { icone: 'fa-shield', cor: 'text-sky-400', rotulo: 'DEF', valor: m.def_base },
                { icone: 'fa-wind', cor: 'text-green-400', rotulo: 'EVA', valor: m.eva_base }
            ],
            _raw: m
        })),
        detalhe: (item) => {
            const m = item._raw;
            const drops = m.drops || {};
            const ids = Object.keys(drops);
            const dropsHtml = ids.length === 0
                ? '<p class="text-slate-500 italic text-sm">Não há registros de itens coletáveis para esta criatura.</p>'
                : `<div class="kz-drops">${ids.map(id => {
                    const it = globalState.cache.itens.get(id);
                    const img = it?.imagemUrl || 'https://placehold.co/100x100/26211d/d4af37?text=?';
                    const nome = it?.nome || 'Item desconhecido';
                    return `<div class="kz-drop" title="${escapeHTML(nome)} (queda máx.: ${escapeHTML(String(drops[id]))})"><img class="kz-drop__img" src="${escapeHTML(img)}" alt="" loading="lazy"><div class="kz-drop__nome">${escapeHTML(nome)}</div></div>`;
                }).join('')}</div>`;
            return `
                <section class="kz-secao kz-largo">
                    <h3 class="kz-secao__titulo"><i class="fas fa-gem"></i> Espólios conhecidos (drops)</h3>
                    ${dropsHtml}
                </section>
                ${secaoTexto('Descrição e lore', m.descricao, 'fa-scroll', { classe: 'kz-largo', vazio: 'Nenhum registro encontrado nos tomos do império…' })}`;
        }
    });
}
