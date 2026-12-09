// ARQUIVO: js/manualRegras/racas.js
// Compêndio de Raças em vitrine padrão (chips por tipo de ser) com URL por raça (/manual/racas/<id>).
import { db } from '../core/firebase.js';
import { collection, getDocs, orderBy, query } from '../core/firebase.js';
import { renderVitrine, secaoTexto, caixaDestaque, etiquetas } from '../core/vitrine.js';

let allRaces = null;
let typeCache = {};

/** @param {string} [idInicial] raça vinda da URL */
export async function renderRacasTab(idInicial) {
    const container = document.getElementById('racas-content');
    if (!container) return;

    container.innerHTML = '<div class="flex h-full items-center justify-center text-slate-500 gap-3 py-20"><i class="fas fa-circle-notch fa-spin"></i><span class="text-xs uppercase tracking-widest font-bold">Invocando linhagens ancestrais…</span></div>';

    try {
        if (!allRaces) {
            const [typeSnap, snap] = await Promise.all([
                getDocs(collection(db, 'rpg_tipos')),
                getDocs(query(collection(db, 'rpg_racas'), orderBy('nome')))
            ]);
            typeSnap.docs.forEach(d => { typeCache[d.id] = d.data().nome; });
            allRaces = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
    } catch (e) {
        console.error('[Raças] erro ao carregar:', e);
        container.innerHTML = '<div class="text-center p-10 bg-red-900/20 border border-red-500/50 rounded-xl text-red-400 m-6">Os pergaminhos foram destruídos (erro de conexão).</div>';
        return;
    }

    const nomeTipo = (id) => typeCache[id] || id;
    const tiposPresentes = [...new Set(allRaces.flatMap(r => (r.tipos || []).map(nomeTipo)))].sort((a, b) => a.localeCompare(b));

    renderVitrine(container, {
        chave: 'racas',
        titulo: 'Compêndio de Raças',
        subtitulo: 'As linhagens que caminham sobre as terras de Imperiall',
        icone: 'fa-dna',
        tom: 'sky',
        idInicial,
        grupos: tiposPresentes.map(t => ({ valor: t, rotulo: t })),
        itens: allRaces.map(r => {
            const tipos = (r.tipos || []).map(nomeTipo);
            return {
                id: r.id,
                nome: r.nome || 'Sem nome',
                imagem: r.imagemUrl || null,
                tag: tipos[0] || 'Raça',
                grupo: tipos[0] || '',
                etiquetas: tipos.slice(1),
                busca: `${tipos.join(' ')} ${(r.habilidadeRacial || '').slice(0, 200)}`,
                stats: [
                    { icone: 'fa-heart', cor: 'text-red-500', rotulo: 'HP base', valor: r.hpRacialBase },
                    { icone: 'fa-star', cor: 'text-blue-400', rotulo: 'MP base', valor: r.mpRacialBase },
                    { icone: 'fa-khanda', cor: 'text-orange-500', rotulo: 'ATK', valor: r.bonusAtkRacaBase },
                    { icone: 'fa-shield-alt', cor: 'text-sky-400', rotulo: 'DEF', valor: r.bonusDefRacaBase },
                    { icone: 'fa-feather-alt', cor: 'text-emerald-400', rotulo: 'EVA', valor: r.bonusEvaRacaBase },
                    { icone: 'fa-shoe-prints', cor: 'text-amber-400', rotulo: 'Movimento', valor: `${r.movimentacao || 0} exp.` }
                ],
                _raw: r
            };
        }),
        detalhe: (item) => {
            const r = item._raw;
            return `
                ${caixaDestaque('Restrições para jogadores', r.restricoesJogadores, 'fa-exclamation-triangle', 'red', { classe: 'kz-largo' })}
                ${caixaDestaque('Dádiva racial', r.habilidadeRacial, 'fa-star', 'amber', { classe: 'kz-largo', vazio: 'Nenhuma habilidade racial documentada.' })}
                ${secaoTexto('Cultura e sociedade', r.culturaSociedade, 'fa-landmark')}
                ${secaoTexto('Lendas e mitos', r.lendasConhecidas, 'fa-book-dead')}
                ${(r.tipos || []).length > 1 ? `<section class="kz-secao"><h3 class="kz-secao__titulo"><i class="fas fa-tags"></i> Tipos de ser</h3>${etiquetas((r.tipos || []).map(nomeTipo), 'sky')}</section>` : ''}`;
        }
    });
}
