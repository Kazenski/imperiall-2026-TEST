// ARQUIVO: js/oMundo/osDeuses.js
// Compêndio de Entidades (deuses, titãs…): lista completa em vitrine padrão, com chips
// por hierarquia (tipoDeSer) e detalhe com URL própria (/mundo/deuses/<id>).
import { db } from '../core/firebase.js';
import { collection, getDocs, orderBy, query } from '../core/firebase.js';
import { renderVitrine, secaoTexto } from '../core/vitrine.js';
import { escapeHTML } from '../core/utils.js';

const COLLECTION_ENTIDADES = 'rpg_entidadesPoderosas';
const ORDEM_TIPOS = ["Entidades Cósmicas", "Deuses Maiores", "Deuses Menores", "Titãs", "Semi Deuses"];

let allEntities = null; // cache do módulo (uma leitura por sessão)

/** @param {string} [idInicial] entidade vinda da URL (/mundo/deuses/<id>) */
export async function renderOsDeusesTab(idInicial) {
    const container = document.getElementById('os-deuses-content');
    if (!container) return;

    container.innerHTML = '<div class="flex h-full items-center justify-center text-slate-500 gap-3 py-20"><i class="fas fa-circle-notch fa-spin"></i><span class="text-xs uppercase tracking-widest font-bold">Invocando registros…</span></div>';

    try {
        if (!allEntities) {
            const snap = await getDocs(query(collection(db, COLLECTION_ENTIDADES), orderBy('nome')));
            allEntities = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
    } catch (e) {
        console.error('[Deuses] erro ao carregar:', e);
        container.innerHTML = '<div class="text-center p-10 bg-red-900/20 border border-red-500/50 rounded-xl text-red-400 m-6">Erro ao carregar os dados. Os deuses não respondem.</div>';
        return;
    }

    const tiposPresentes = [...new Set(allEntities.map(e => e.tipoDeSer).filter(Boolean))]
        .sort((a, b) => (ORDEM_TIPOS.indexOf(a) + 1 || 99) - (ORDEM_TIPOS.indexOf(b) + 1 || 99) || a.localeCompare(b));

    renderVitrine(container, {
        chave: 'deuses',
        titulo: 'Compêndio de Entidades',
        subtitulo: 'Deuses, Titãs e Entidades que regem o universo de Imperiall',
        icone: 'fa-bolt',
        tom: 'amber',
        formato: 'quadrado',
        idInicial,
        grupos: tiposPresentes.map(t => ({ valor: t, rotulo: t })),
        itens: allEntities.map(e => ({
            id: e.id,
            nome: e.nome || 'Sem nome',
            imagem: e.imageUrls?.imagem1 || null,
            tag: e.tipoDeSer || 'Entidade',
            grupo: e.tipoDeSer || '',
            busca: `${e.historia || ''} ${e.curiosidades || ''}`.slice(0, 400),
            stats: [
                { icone: 'fa-heart', cor: 'text-red-500', rotulo: 'HP', valor: e.hpMaxPersonagemBase },
                { icone: 'fa-star', cor: 'text-blue-400', rotulo: 'MP', valor: e.mpMaxPersonagemBase },
                { icone: 'fa-khanda', cor: 'text-orange-500', rotulo: 'ATK', valor: e.atk_base },
                { icone: 'fa-shield-alt', cor: 'text-sky-400', rotulo: 'DEF', valor: e.def_base },
                { icone: 'fa-feather-alt', cor: 'text-emerald-400', rotulo: 'EVA', valor: e.eva_base }
            ],
            _raw: e
        })),
        detalhe: (item) => {
            const e = item._raw;
            const s = e.supremacia || {};
            return `
                <section class="kz-secao kz-largo">
                    <h3 class="kz-secao__titulo"><i class="fas fa-hands-praying"></i> Supremacia (Devoção)</h3>
                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div class="kz-destaque-caixa kz-destaque-caixa--red"><h3 class="kz-secao__titulo"><i class="fas fa-ban"></i> Restrições</h3><p>${escapeHTML(s.restricoes || 'Nenhuma')}</p></div>
                        <div class="kz-destaque-caixa kz-destaque-caixa--sky"><h3 class="kz-secao__titulo"><i class="fas fa-balance-scale"></i> Obrigações</h3><p>${escapeHTML(s.obrigacoes || 'Nenhuma')}</p></div>
                        <div class="kz-destaque-caixa kz-destaque-caixa--amber"><h3 class="kz-secao__titulo"><i class="fas fa-gift"></i> Bônus Especiais</h3><p>${escapeHTML(s.bonusEspeciais || 'Nenhum')}</p></div>
                    </div>
                </section>
                ${secaoTexto('História', e.historia, 'fa-book-journal-whills', { classe: 'kz-largo', vazio: 'Nenhuma informação revelada.' })}
                ${secaoTexto('Características Físicas', e.caracteristicasFisicas, 'fa-eye', { vazio: 'Nenhuma informação revelada.' })}
                ${secaoTexto('Curiosidades', e.curiosidades, 'fa-scroll', { vazio: 'Nenhuma informação revelada.' })}`;
        }
    });
}
