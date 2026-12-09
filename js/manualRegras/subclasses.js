// ARQUIVO: js/manualRegras/subclasses.js
// Compêndio de Subclasses: TODAS as subclasses em vitrine padrão, com chips pela classe-mãe
// (antes exigia escolher a classe num seletor) e URL por subclasse (/manual/subclasses/<id>).
import { db } from '../core/firebase.js';
import { collection, getDocs, orderBy, query } from '../core/firebase.js';
import { renderVitrine, secaoTexto, caixaDestaque, etiquetas } from '../core/vitrine.js';

let dados = null; // { subclasses, classeDe: Map(subId -> {id,nome}), skills }

/** @param {string} [idInicial] subclasse vinda da URL */
export async function renderSubclassesTab(idInicial) {
    const container = document.getElementById('subclasses-content');
    if (!container) return;

    container.innerHTML = '<div class="flex h-full items-center justify-center text-slate-500 gap-3 py-20"><i class="fas fa-circle-notch fa-spin"></i><span class="text-xs uppercase tracking-widest font-bold">Lendo ramificações…</span></div>';

    try {
        if (!dados) {
            const [classSnap, subSnap, skillSnap] = await Promise.all([
                getDocs(query(collection(db, 'rpg_classes'), orderBy('nome'))),
                getDocs(query(collection(db, 'rpg_subclasses'), orderBy('nome'))),
                getDocs(collection(db, 'rpg_habilidades'))
            ]);
            const classeDe = new Map();
            classSnap.docs.forEach(d => {
                const c = d.data();
                (c.subclasses || []).forEach(subId => classeDe.set(subId, { id: d.id, nome: c.nome }));
            });
            dados = {
                subclasses: subSnap.docs.map(d => ({ id: d.id, ...d.data() })),
                classeDe,
                skills: skillSnap.docs.map(d => ({ id: d.id, ...d.data() }))
            };
        }
    } catch (e) {
        console.error('[Subclasses] erro ao carregar:', e);
        container.innerHTML = '<div class="text-center p-10 bg-red-900/20 border border-red-500/50 rounded-xl text-red-400 m-6">Falha ao ler os tomos (erro de conexão).</div>';
        return;
    }

    const { subclasses, classeDe, skills } = dados;
    const classesPresentes = [...new Map(subclasses.map(s => classeDe.get(s.id)).filter(Boolean).map(c => [c.id, c])).values()]
        .sort((a, b) => a.nome.localeCompare(b.nome));
    const semClasse = subclasses.some(s => !classeDe.has(s.id));

    renderVitrine(container, {
        chave: 'subclasses',
        titulo: 'Compêndio de Subclasses',
        subtitulo: 'As especializações de cada caminho',
        icone: 'fa-project-diagram',
        tom: 'purple',
        idInicial,
        grupos: [...classesPresentes.map(c => ({ valor: c.id, rotulo: c.nome })), ...(semClasse ? [{ valor: '__sem', rotulo: 'Sem classe' }] : [])],
        itens: subclasses.map(s => {
            const classe = classeDe.get(s.id);
            return {
                id: s.id,
                nome: s.nome || 'Sem nome',
                imagem: s.imagemUrl || null,
                tag: classe?.nome || 'Sem classe',
                grupo: classe?.id || '__sem',
                busca: `${classe?.nome || ''} ${(s.habilidadeEspecialSubclasse || '').slice(0, 200)}`,
                stats: [
                    { icone: 'fa-heart', cor: 'text-red-500', rotulo: 'HP bônus', valor: s.bonusHpSubclasseBase },
                    { icone: 'fa-star', cor: 'text-blue-400', rotulo: 'MP bônus', valor: s.bonusMpSubclasseBase },
                    { icone: 'fa-khanda', cor: 'text-orange-500', rotulo: 'ATK', valor: s.bonusAtaqueSubclasseBase },
                    { icone: 'fa-shield-alt', cor: 'text-sky-400', rotulo: 'DEF', valor: s.bonusDefesaSubclasseBase },
                    { icone: 'fa-feather-alt', cor: 'text-emerald-400', rotulo: 'EVA', valor: s.bonusEvasaoSubclasseBase }
                ],
                _raw: s
            };
        }),
        detalhe: (item) => {
            const s = item._raw;
            const tecnicas = skills.filter(k => k.restricaoSubclasses?.includes(s.id)).map(k => k.nome).sort((a, b) => a.localeCompare(b));
            return `
                ${caixaDestaque('Dádiva da subclasse', s.habilidadeEspecialSubclasse, 'fa-star', 'amber', { classe: 'kz-largo', vazio: 'Nenhuma habilidade especial informada.' })}
                <section class="kz-secao kz-largo"><h3 class="kz-secao__titulo"><i class="fas fa-wand-sparkles"></i> Técnicas exclusivas</h3>${etiquetas(tecnicas, 'purple')}</section>
                ${secaoTexto('Descrição', s.descricao, 'fa-scroll', { classe: 'kz-largo' })}`;
        }
    });
}
