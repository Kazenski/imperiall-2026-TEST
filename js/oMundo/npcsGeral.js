// ARQUIVO: js/oMundo/npcsGeral.js
// Compêndio de NPCs: lista completa em vitrine padrão (chips por tipo de ser) e detalhe
// com URL própria (/mundo/npcs/<id>).
import { db } from '../core/firebase.js';
import { collection, getDocs, orderBy, query } from '../core/firebase.js';
import { renderVitrine, secaoTexto } from '../core/vitrine.js';
import { escapeHTML } from '../core/utils.js';

const COLLECTION_NPCS = 'rpg_Npcs';
let allNpcs = null;

/** @param {string} [idInicial] NPC vindo da URL (/mundo/npcs/<id>) */
export async function renderNpcsGeralTab(idInicial) {
    const container = document.getElementById('npcs-geral-content');
    if (!container) return;

    container.innerHTML = '<div class="flex h-full items-center justify-center text-slate-500 gap-3 py-20"><i class="fas fa-circle-notch fa-spin"></i><span class="text-xs uppercase tracking-widest font-bold">Buscando registros…</span></div>';

    try {
        if (!allNpcs) {
            const snap = await getDocs(query(collection(db, COLLECTION_NPCS), orderBy('nome')));
            allNpcs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
    } catch (e) {
        console.error('[NPCs] erro ao carregar:', e);
        container.innerHTML = '<div class="text-center p-10 bg-red-900/20 border border-red-500/50 rounded-xl text-red-400 m-6">Os arquivos foram perdidos (erro de conexão).</div>';
        return;
    }

    renderVitrine(container, {
        chave: 'npcs',
        titulo: 'Compêndio de NPCs',
        subtitulo: 'Personagens notáveis e habitantes do mundo',
        icone: 'fa-users',
        tom: 'amber',
        idInicial,
        itens: allNpcs.map(n => ({
            id: n.id,
            nome: n.nome || 'Sem nome',
            imagem: n.imageUrls?.imagem1 || n.imagemUrl || null,
            tag: n.tipoDeSer || 'Indivíduo',
            grupo: n.tipoDeSer || '',
            etiquetas: [n.ocupacao, n.raca, n.localizacao].filter(Boolean),
            busca: `${n.ocupacao || ''} ${n.raca || ''} ${n.localizacao || ''} ${(n.historia || '').slice(0, 300)}`,
            stats: [
                { icone: 'fa-heart', cor: 'text-red-500', rotulo: 'HP', valor: n.hpMaxPersonagemBase },
                { icone: 'fa-star', cor: 'text-blue-400', rotulo: 'MP', valor: n.mpMaxPersonagemBase },
                { icone: 'fa-khanda', cor: 'text-orange-500', rotulo: 'ATK', valor: n.atk_base },
                { icone: 'fa-shield-alt', cor: 'text-sky-400', rotulo: 'DEF', valor: n.def_base },
                { icone: 'fa-feather-alt', cor: 'text-emerald-400', rotulo: 'EVA', valor: n.eva_base }
            ],
            _raw: n
        })),
        detalhe: (item) => {
            const n = item._raw;
            const s = n.supremacia || {};
            const temSupremacia = s.restricoes || s.obrigacoes || s.bonusEspeciais;
            return `
                ${temSupremacia ? `
                <section class="kz-secao kz-largo">
                    <h3 class="kz-secao__titulo"><i class="fas fa-handshake"></i> Supremacia (Interação)</h3>
                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div class="kz-destaque-caixa kz-destaque-caixa--red"><h3 class="kz-secao__titulo"><i class="fas fa-ban"></i> Restrições</h3><p>${escapeHTML(s.restricoes || 'Nenhuma')}</p></div>
                        <div class="kz-destaque-caixa kz-destaque-caixa--sky"><h3 class="kz-secao__titulo"><i class="fas fa-balance-scale"></i> Obrigações</h3><p>${escapeHTML(s.obrigacoes || 'Nenhuma')}</p></div>
                        <div class="kz-destaque-caixa kz-destaque-caixa--amber"><h3 class="kz-secao__titulo"><i class="fas fa-gift"></i> Bônus Especiais</h3><p>${escapeHTML(s.bonusEspeciais || 'Nenhum')}</p></div>
                    </div>
                </section>` : ''}
                ${secaoTexto('História', n.historia, 'fa-book-journal-whills', { classe: 'kz-largo' })}
                ${secaoTexto('Características Físicas', n.caracteristicasFisicas, 'fa-eye')}
                ${secaoTexto('Curiosidades', n.curiosidades, 'fa-scroll')}`;
        }
    });
}
