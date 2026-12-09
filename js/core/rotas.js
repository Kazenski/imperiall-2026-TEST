// ARQUIVO: js/core/rotas.js
// Tabela única de rotas do site: cada tela tem um id (o antigo "tabId"), uma URL real,
// o grupo de menu a que pertence, quem pode abrir e qual módulo renderiza.
//
// O módulo é carregado SOB DEMANDA (import() dinâmico) na primeira vez que a rota abre;
// o main.js não importa mais todas as telas no boot. `modulo` é o caminho relativo a js/
// sem a extensão; `render(mod, target)` recebe o módulo já carregado e o container.
//
// Regras de acesso (`papel`): 'todos' | 'mestre' (mestre ou admin) | 'admin'.
// `precisaPersonagem`: a tela só funciona com um personagem ativo (abas da ficha).
// `limpar`: zera o innerHTML do container antes de renderizar (telas que montam tudo de novo).
// `layout`: 'inicio' (sem barras laterais, sem padding) | 'cheio' (sem padding, sem rolagem) | 'padrao'.
import { globalState } from './state.js';

const r = (id, path, grupo, label, icone, modulo, render, extra = {}) => ({
    id, path, grupo, label, icone, modulo, render,
    papel: 'todos', precisaPersonagem: false, limpar: true, layout: 'padrao', container: `${id}-content`,
    ...extra
});

export const ROTAS = [
    // ---- Início ----
    r('inicio', '/', 'Início', 'Página Inicial', 'fa-home', 'inicio/inicio', m => m.renderInicioTab(), { layout: 'inicio', titulo: 'Início' }),

    // ---- O Mundo ----
    r('conheca-mundo', '/mundo', 'O Mundo', 'Conheça o mundo', 'fa-globe', 'oMundo/conhecaMundo', m => m.renderConhecaMundoTab()),
    // `param: 'id'` = a rota aceita /caminho/<id> (ex.: /mundo/deuses/abc) e repassa em params.id
    r('os-deuses', '/mundo/deuses', 'O Mundo', 'Os Deuses', 'fa-bolt', 'oMundo/osDeuses', (m, _alvo, p) => m.renderOsDeusesTab(p?.id), { param: 'id' }),
    r('lendas-mundo', '/mundo/lendas', 'O Mundo', 'Lendas do Mundo', 'fa-book-dead', 'oMundo/lendasMundo', m => m.renderLendasMundoTab()),
    r('npcs-geral', '/mundo/npcs', 'O Mundo', 'NPCs Importantes', 'fa-users', 'oMundo/npcsGeral', (m, _alvo, p) => m.renderNpcsGeralTab(p?.id), { param: 'id' }),
    r('teia-conexoes', '/mundo/teia', 'O Mundo', 'Teia de Conexões', 'fa-network-wired', 'tabs/teiaConexoes', (m, alvo) => m.renderTeiaConexoesTab(alvo)),
    r('bestiario', '/mundo/bestiario', 'O Mundo', 'Bestiário', 'fa-dragon', 'oMundo/bestiario', (m, _alvo, p) => m.renderBestiarioTab(p?.id), { param: 'id' }),

    // ---- Manual e Regras ----
    r('manual-geral', '/manual', 'Manual e Regras', 'Bases e Manual', 'fa-book-open', 'manualRegras/manualGeral', m => m.renderManualGeralTab()),
    r('racas', '/manual/racas', 'Manual e Regras', 'Raças', 'fa-dna', 'manualRegras/racas', (m, _a, p) => m.renderRacasTab(p?.id), { param: 'id' }),
    r('classes', '/manual/classes', 'Manual e Regras', 'Classes', 'fa-khanda', 'manualRegras/classes', (m, _a, p) => m.renderClassesTab(p?.id), { param: 'id' }),
    r('subclasses', '/manual/subclasses', 'Manual e Regras', 'Subclasses', 'fa-project-diagram', 'manualRegras/subclasses', (m, _a, p) => m.renderSubclassesTab(p?.id), { param: 'id' }),
    r('habilidades-regras', '/manual/habilidades', 'Manual e Regras', 'Habilidades', 'fa-book-open', 'manualRegras/habilidades', m => m.renderHabilidadesTab()),
    r('profissoes-regras', '/manual/profissoes', 'Manual e Regras', 'Profissões', 'fa-hammer', 'manualRegras/profissoes', m => m.renderProfissoesTab()),

    // ---- Ao Mestre ----
    r('comandos-dash-mestre', '/mestre/dash', 'Ao Mestre', 'Dash Mestre', 'fa-chess-board', 'aoMestre/comandosDashMestre', m => m.renderComandosDashMestreTab(), { papel: 'mestre' }),
    r('criar-historias', '/mestre/historias', 'Ao Mestre', 'Criar Histórias', 'fa-project-diagram', 'aoMestre/criarHistorias', m => m.renderCriarHistoriasTab(), { papel: 'mestre' }),
    r('cadastro-npcs', '/mestre/npcs', 'Ao Mestre', 'Cad. NPCs', 'fa-user-plus', 'aoMestre/cadastroNpcs', m => m.renderCadastroNpcsTab(), { papel: 'mestre' }),
    r('cadastro-monstros', '/mestre/monstros', 'Ao Mestre', 'Cad. Monstros', 'fa-dragon', 'aoMestre/cadastroMonstrosSeres', m => m.renderCadastroMonstrosTab(), { papel: 'mestre' }),
    r('cadastro-itens', '/mestre/itens', 'Ao Mestre', 'Cad. Itens', 'fa-gem', 'aoMestre/cadastroItens', m => m.renderCadastroItensTab(), { papel: 'mestre' }),
    r('cadastro-sets-especiais', '/mestre/sets', 'Ao Mestre', 'Cad. Sets Especiais', 'fa-layer-group', 'aoMestre/cadastroSetsEspeciais', m => m.renderCadastroSetsEspeciaisTab(), { papel: 'mestre' }),
    r('lore-personagens', '/mestre/lore', 'Ao Mestre', 'Lore Personagens', 'fa-scroll', 'aoMestre/lorePersonagens', m => m.renderLorePersonagensTab(), { papel: 'mestre' }),
    r('drops-monstros', '/mestre/drops', 'Ao Mestre', 'Drops Monstros', 'fa-gift', 'aoMestre/dropsMonstros', m => m.renderDropsMonstrosTab(), { papel: 'mestre' }),
    r('mapa-mundial', '/mestre/mapa', 'Ao Mestre', 'Mapa (Fog of War)', 'fa-map', 'admin/mapaMundial', m => m.renderMapaMundialTab(), { papel: 'mestre', layout: 'cheio' }),

    // ---- Painel Admin ----
    r('cadastro-craft', '/admin/craft', 'Painel Admin', 'Engenharia Craft', 'fa-tools', 'admin/cadastroCraft', m => m.renderCadastroCraftTab(), { papel: 'admin' }),
    r('cadastro-pets', '/admin/pets', 'Painel Admin', 'Gestor Bestiário', 'fa-paw', 'admin/cadastroPets', m => m.renderCadastroPetsTab(), { papel: 'admin' }),
    r('cadastro-reputacao', '/admin/imperio', 'Painel Admin', 'Gestor Império', 'fa-chess-rook', 'admin/cadastroReputacao', m => m.renderCadastroReputacaoTab(), { papel: 'admin' }),
    r('backoffice', '/admin/backoffice', 'Painel Admin', 'Backoffice', 'fa-database', 'admin/backoffice', m => m.renderBackofficeTab(), { papel: 'admin' }),
    r('backups', '/admin/backups', 'Painel Admin', 'Backups', 'fa-server', 'admin/backups', m => m.renderBackupsTab(), { papel: 'admin' }),
    r('cadastro-constelacoes', '/admin/constelacoes', 'Painel Admin', 'Matriz de Estrelas', 'fa-project-diagram', 'admin/cadastroConstelacoes', m => m.renderCadastroConstelacoesTab(), { papel: 'admin' }),
    r('cadastro-deuses', '/admin/deuses', 'Painel Admin', 'Panteão Divino', 'fa-om', 'admin/cadastroDeuses', m => m.renderCadastroDeusesTab(), { papel: 'admin' }),
    r('cadastro-ego', '/admin/ego', 'Painel Admin', 'Forja Espiritual', 'fa-gavel', 'admin/cadastroEgo', m => m.renderCadastroEgoTab(), { papel: 'admin' }),
    r('cadastro-lojas', '/admin/lojas', 'Painel Admin', 'Engine Econômica', 'fa-coins', 'admin/cadastroLojas', m => m.renderCadastroLojasTab(), { papel: 'admin' }),
    r('cadastro-noticias', '/admin/noticias', 'Painel Admin', 'Diário Mestre', 'fa-newspaper', 'admin/cadastroNoticias', m => m.renderCadastroNoticiasTab(), { papel: 'admin' }),
    r('firebase-muda-all', '/admin/injecao-db', 'Painel Admin', 'Injeção DB', 'fa-biohazard', 'admin/firebaseMudaAll', m => m.renderFirebaseMudaAllTab(), { papel: 'admin' }),
    r('firebase-muda-if', '/admin/mutacao-db', 'Painel Admin', 'Mutação DB (IF)', 'fa-filter', 'admin/firebaseMudaIf', m => m.renderFirebaseMudaIfTab(), { papel: 'admin' }),
    r('gerar-tabela-xp', '/admin/niveis', 'Painel Admin', 'Engine de Níveis', 'fa-chart-line', 'admin/gerarTabelaXp', m => m.renderGerarTabelaXpTab(), { papel: 'admin' }),
    r('cadastro-users', '/admin/usuarios', 'Painel Admin', 'Controle de Usuários', 'fa-users-cog', 'admin/CadastroUsers', m => m.renderCadastroUsersTab(), { papel: 'admin' }),

    // ---- Ao Jogador ----
    r('simular-ficha', '/jogador/simular', 'Ao Jogador', 'Simular Ficha', 'fa-flask', 'aoJogador/simularFicha', m => m.renderSimularFichaTab()),
    r('galeria-imagens', '/jogador/galeria', 'Ao Jogador', 'Galeria de Imagens', 'fa-images', null, () => window.renderBlankPage('Galeria de Imagens'), { container: null }),

    // ---- Ficha de Personagem (abas que precisam de personagem ativo) ----
    r('painel-fichas', '/ficha', 'Ficha', 'Painel de Ficha', 'fa-user', 'tabs/painelFichas', (m) => {
        // Sem personagem mostra a lista/criação; com personagem abre o editor direto
        if (globalState.selectedCharacterId) m.renderFichaEditor(globalState.selectedCharacterId);
        else m.renderPainelFichas();
    }, { limpar: false }),
    r('minhas-habilidades', '/ficha/habilidades', 'Ficha', 'Minhas Habilidades', 'fa-fire', 'tabs/habilidades', m => { m.renderMinhasHabilidades(); window.renderSkillUsageLogs?.(); }, { precisaPersonagem: true, limpar: false }),
    r('mochila', '/ficha/mochila', 'Ficha', 'Mochila', 'fa-briefcase', 'tabs/mochila', m => m.renderMochila(), { precisaPersonagem: true, limpar: false, aoCarregar: m => m.setupMochilaListeners?.() }),
    r('itens-equipados', '/ficha/equipamentos', 'Ficha', 'Itens Equipados', 'fa-tshirt', 'tabs/itensEquipados', m => m.renderItensEquipados(), { precisaPersonagem: true, limpar: false }),
    r('calculadora-atributos', '/ficha/status', 'Ficha', 'Status Base', 'fa-chart-bar', 'tabs/calcAtributos', m => m.renderCalculadoraAtributos(), { precisaPersonagem: true, limpar: false }),
    r('constelacao', '/ficha/constelacao', 'Ficha', 'Constelação', 'fa-star', 'tabs/constelacao', m => m.renderConstelacaoTab(), { precisaPersonagem: true, limpar: false, aoCarregar: m => m.setupConstelacaoListeners?.() }),
    r('crafting', '/ficha/oficina', 'Ficha', 'Oficina de Criação', 'fa-hammer', 'tabs/crafting', m => m.renderCraftingTab(), { precisaPersonagem: true, limpar: false, aoCarregar: m => m.setupCraftingListeners?.() }),
    r('extracao', '/ficha/extracao', 'Ficha', 'Extração e Reciclagem', 'fa-recycle', 'tabs/extracao', m => m.renderExtracaoTab(), { precisaPersonagem: true, limpar: false, aoCarregar: m => m.setupExtracaoListeners?.() }),
    r('colecao-craft', '/ficha/colecao', 'Ficha', 'Diário de Coleção', 'fa-book-atlas', 'tabs/colecao', m => m.renderCollectionTab(), { precisaPersonagem: true, limpar: false }),
    r('arma-espiritual', '/ficha/arma-espiritual', 'Ficha', 'Arma Espiritual', 'fa-ghost', 'tabs/armaEspiritual', m => m.renderArmaEspiritualTab(), { precisaPersonagem: true, limpar: false }),
    r('meus-pets', '/ficha/pets', 'Ficha', 'Meus Pets', 'fa-dragon', 'tabs/pets', m => m.renderPetsTab(), { precisaPersonagem: true, limpar: false }),
    r('recursos-reputacao', '/ficha/imperio', 'Ficha', 'Império (Recursos)', 'fa-crown', 'tabs/reputacao', m => m.renderReputacaoTab(), { precisaPersonagem: true, limpar: false }),
    r('comercio', '/ficha/comercio', 'Ficha', 'Comércio Local', 'fa-coins', 'tabs/comercio', m => { if (globalState.commerce) globalState.commerce.sellableCache = null; m.renderComercioTab(); }, { precisaPersonagem: true, limpar: false }),
    r('mapa-movimento', '/ficha/mapa', 'Ficha', 'Mapa Mundi', 'fa-map-marked-alt', 'tabs/mapa', m => setTimeout(() => m.renderMapaTab(), 100), { precisaPersonagem: true, limpar: false }),
    r('arena-combate', '/ficha/arena', 'Ficha', 'Arena de Combate', 'fa-chess-board', 'tabs/arena', () => window.arena?.init?.(), { precisaPersonagem: true, limpar: false }),

    // ---- Atualizações ----
    r('atualizacoes-novidades', '/atualizacoes', 'Atualizações', 'Novidades', 'fa-bullhorn', 'atualizacoes/atualizacoes', m => m.renderAtualizacoesTab()),

    // ---- Abas sem botão de menu (acessíveis por código) ----
    r('rolagem-dados', '/ficha/rolagens', 'Ficha', 'Rolagem de Dados', 'fa-dice-d20', 'tabs/rolagemDados', m => m.renderRolagemDados(), { precisaPersonagem: true, limpar: false, oculta: true }),
    r('calculadora-combate', '/ficha/combate', 'Ficha', 'Calculadora de Combate', 'fa-calculator', 'tabs/calcCombate', m => m.renderCalculadoraCombate(), { precisaPersonagem: true, limpar: false, oculta: true }),
];

/** Menus na ordem em que aparecem. Cada grupo lista ids de rotas; um id pode aparecer em
 *  mais de um grupo (ex.: cadastros que Mestre e Admin enxergam). */
export const MENUS = {
    'Início': ['inicio'],
    'O Mundo': ['conheca-mundo', 'os-deuses', 'lendas-mundo', 'npcs-geral', 'teia-conexoes', 'bestiario'],
    'Manual e Regras': ['manual-geral', 'racas', 'classes', 'subclasses', 'habilidades-regras', 'profissoes-regras'],
    'Ao Mestre': ['comandos-dash-mestre', 'criar-historias', 'cadastro-npcs', 'cadastro-monstros', 'cadastro-itens', 'cadastro-sets-especiais', 'cadastro-craft', 'cadastro-pets', 'cadastro-reputacao', 'lore-personagens', 'drops-monstros', 'mapa-mundial'],
    'Painel Admin': ['cadastro-npcs', 'drops-monstros', 'cadastro-itens', 'cadastro-sets-especiais', 'backoffice', 'backups', 'cadastro-constelacoes', 'cadastro-craft', 'cadastro-deuses', 'cadastro-ego', 'cadastro-lojas', 'cadastro-noticias', 'cadastro-pets', 'cadastro-reputacao', 'firebase-muda-all', 'firebase-muda-if', 'gerar-tabela-xp', 'mapa-mundial', 'cadastro-users'],
    'Ao Jogador': ['simular-ficha', 'painel-fichas', 'galeria-imagens'],
    'Ficha': ROTAS.filter(x => x.grupo === 'Ficha' && !x.oculta).map(x => x.id),
    'Atualizações': ['atualizacoes-novidades']
};

const POR_ID = new Map(ROTAS.map(x => [x.id, x]));
const POR_PATH = new Map(ROTAS.map(x => [x.path, x]));

/** Aceita o id puro ou o id antigo com sufixo "-content". */
export function rotaPorId(id) {
    if (!id) return null;
    return POR_ID.get(String(id).replace(/-content$/, '')) || null;
}

export function normalizarPath(path) {
    let p = String(path || '/').split('?')[0].split('#')[0];
    p = p.replace(/\/index\.html$/, '/').replace(/\/+$/, '');
    return p || '/';
}

export function rotaPorPath(path) {
    return resolverPath(path).rota;
}

/** Resolve um caminho em { rota, params }. Aceita o caminho exato ou, para rotas com
 *  `param`, o caminho + "/<valor>" (ex.: /mundo/npcs/abc → { rota npcs-geral, { id: 'abc' } }). */
export function resolverPath(path) {
    const p = normalizarPath(path);
    const exata = POR_PATH.get(p);
    if (exata) return { rota: exata, params: {} };
    const barra = p.lastIndexOf('/');
    if (barra > 0) {
        const base = p.slice(0, barra);
        const valor = p.slice(barra + 1);
        const rota = POR_PATH.get(base);
        if (rota?.param && valor) {
            let decodificado = valor;
            try { decodificado = decodeURIComponent(valor); } catch { /* mantém cru */ }
            return { rota, params: { [rota.param]: decodificado } };
        }
    }
    return { rota: null, params: {} };
}

/** Caminho completo de uma rota com (ou sem) o valor do parâmetro. */
export function pathDaRota(rota, params = {}) {
    if (!rota) return '/';
    const valor = rota.param ? params?.[rota.param] : null;
    return valor ? `${rota.path}/${encodeURIComponent(String(valor))}` : rota.path;
}

/** Decide se o papel atual pode abrir a rota. */
export function podeAcessar(rota, { papel = 'jogador', isAdmin = false } = {}) {
    if (!rota) return { ok: false, motivo: 'Página não encontrada.' };
    const ehAdmin = isAdmin || papel === 'admin';
    const ehMestre = ehAdmin || papel === 'mestre';
    if (rota.papel === 'admin' && !ehAdmin) return { ok: false, motivo: 'Esta área é exclusiva do administrador.' };
    if (rota.papel === 'mestre' && !ehMestre) return { ok: false, motivo: 'Esta área é exclusiva do Mestre.' };
    return { ok: true };
}

/** Grupo "de menu" que a rota representa visualmente (Ficha pertence a "Ao Jogador" no topo). */
export function grupoDoTopo(rota) {
    return rota?.grupo === 'Ficha' ? 'Ao Jogador' : rota?.grupo;
}
