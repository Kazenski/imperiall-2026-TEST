// ARQUIVO: js/manualRegras/classes.js
// Compêndio de Classes em vitrine padrão, com URL por classe (/manual/classes/<id>).
import { db } from '../core/firebase.js';
import { collection, getDocs, orderBy, query } from '../core/firebase.js';
import { renderVitrine, secaoTexto, caixaDestaque, etiquetas } from '../core/vitrine.js';
import { escapeHTML } from '../core/utils.js';

let dados = null; // { classes, subclassCache, skills }

const ROTULOS_CLASSIFICACAO = {
    escalabilidade: ['Escalabilidade', 'fa-scale-balanced'],
    facilidade: ['Facilidade', 'fa-bolt'],
    utilidadeGrupo: ['Utilidade em grupo', 'fa-users'],
    controleGrupo: ['Controle de grupo', 'fa-bullseye'],
    capacidadeDefesa: ['Capacidade defensiva', 'fa-shield-alt'],
    poderAtaque: ['Poder de ataque', 'fa-bolt-lightning']
};

/** @param {string} [idInicial] classe vinda da URL */
export async function renderClassesTab(idInicial) {
    const container = document.getElementById('classes-content');
    if (!container) return;

    container.innerHTML = '<div class="flex h-full items-center justify-center text-slate-500 gap-3 py-20"><i class="fas fa-circle-notch fa-spin"></i><span class="text-xs uppercase tracking-widest font-bold">Abrindo os manuais…</span></div>';

    try {
        if (!dados) {
            const [classSnap, subSnap, skillSnap] = await Promise.all([
                getDocs(query(collection(db, 'rpg_classes'), orderBy('nome'))),
                getDocs(collection(db, 'rpg_subclasses')),
                getDocs(collection(db, 'rpg_habilidades'))
            ]);
            const subclassCache = {};
            subSnap.docs.forEach(d => { subclassCache[d.id] = d.data().nome; });
            dados = {
                classes: classSnap.docs.map(d => ({ id: d.id, ...d.data() })),
                subclassCache,
                skills: skillSnap.docs.map(d => ({ id: d.id, ...d.data() }))
            };
        }
    } catch (e) {
        console.error('[Classes] erro ao carregar:', e);
        container.innerHTML = '<div class="text-center p-10 bg-red-900/20 border border-red-500/50 rounded-xl text-red-400 m-6">Os manuais foram destruídos (erro de conexão).</div>';
        return;
    }

    const { classes, subclassCache, skills } = dados;

    renderVitrine(container, {
        chave: 'classes',
        titulo: 'Compêndio de Classes',
        subtitulo: 'Os caminhos de combate e magia de Imperiall',
        icone: 'fa-khanda',
        tom: 'amber',
        idInicial,
        itens: classes.map(c => ({
            id: c.id,
            nome: c.nome || 'Sem nome',
            imagem: c.imagemUrl || null,
            tag: `${(c.subclasses || []).length} subclasse${(c.subclasses || []).length === 1 ? '' : 's'}`,
            etiquetas: (c.subclasses || []).map(id => subclassCache[id]).filter(Boolean),
            busca: `${(c.subclasses || []).map(id => subclassCache[id] || '').join(' ')} ${(c.habilidadeEspecialClasse || '').slice(0, 200)}`,
            stats: [
                { icone: 'fa-heart', cor: 'text-red-500', rotulo: 'HP base', valor: c.bonusHpClasseBase },
                { icone: 'fa-star', cor: 'text-blue-400', rotulo: 'MP base', valor: c.bonusMpClasseBase },
                { icone: 'fa-khanda', cor: 'text-orange-500', rotulo: 'ATK', valor: c.bonusAtaqueClasseBase },
                { icone: 'fa-shield-alt', cor: 'text-sky-400', rotulo: 'DEF', valor: c.bonusDefesaClasseBase },
                { icone: 'fa-feather-alt', cor: 'text-emerald-400', rotulo: 'EVA', valor: c.bonusEvasaoClasseBase }
            ],
            _raw: c
        })),
        detalhe: (item) => {
            const c = item._raw;
            const subIds = new Set(c.subclasses || []);
            const skillsClasse = skills.filter(s => s.restricaoClasses?.includes(c.id)).map(s => s.nome).sort((a, b) => a.localeCompare(b));
            const skillsSub = skills.filter(s => s.restricaoSubclasses?.some(id => subIds.has(id))).map(s => s.nome).sort((a, b) => a.localeCompare(b));
            const classificacao = c.classificacao ? Object.entries(c.classificacao).map(([k, v]) => {
                const [rot, ic] = ROTULOS_CLASSIFICACAO[k] || [k.replace(/([A-Z])/g, ' $1'), 'fa-star'];
                return `<div class="kz-stat"><i class="fas ${ic} text-slate-400"></i><div class="kz-stat__texto"><span class="kz-stat__rotulo">${escapeHTML(rot)}</span><span class="kz-stat__valor">${escapeHTML(String(v))}</span></div></div>`;
            }).join('') : '';
            return `
                ${classificacao ? `<section class="kz-secao kz-largo"><h3 class="kz-secao__titulo"><i class="fas fa-chart-simple"></i> Classificação</h3><div class="kz-detalhe__stats">${classificacao}</div></section>` : ''}
                ${caixaDestaque('Restrições para jogadores', c.restricoesJogadores, 'fa-exclamation-triangle', 'red', { classe: 'kz-largo' })}
                ${caixaDestaque('Dádiva da classe', c.habilidadeEspecialClasse, 'fa-star', 'amber', { classe: 'kz-largo', vazio: 'Nenhuma habilidade especial documentada.' })}
                <section class="kz-secao"><h3 class="kz-secao__titulo"><i class="fas fa-project-diagram"></i> Caminhos (subclasses)</h3>${etiquetas((c.subclasses || []).map(id => subclassCache[id] || id), 'emerald')}</section>
                <section class="kz-secao"><h3 class="kz-secao__titulo"><i class="fas fa-book-open"></i> Técnicas desta classe</h3>${etiquetas(skillsClasse, 'sky')}</section>
                <section class="kz-secao kz-largo"><h3 class="kz-secao__titulo"><i class="fas fa-wand-sparkles"></i> Técnicas exclusivas de subclasse</h3>${etiquetas(skillsSub, 'purple')}</section>
                ${secaoTexto('Descrição', c.descricao, 'fa-scroll', { classe: 'kz-largo' })}`;
        }
    });
}
