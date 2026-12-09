// ARQUIVO: js/main.js

import { auth, db, storage, supabase, signInWithGoogle, signOut, onAuthStateChanged, collection, getDocs, doc, getDoc, onSnapshot, query, where, orderBy, writeBatch, runTransaction, deleteField, increment, updateDoc, addDoc, serverTimestamp, setDoc } from './core/firebase.js';
import { globalState, ADMIN_EMAIL, PLACEHOLDER_IMAGE_URL, COINS } from './core/state.js';
import { createBonusObject, calculateMainStats, getFomeDebuffMultiplier } from './core/calculos.js';
import { iniciarModoJogador, restaurarModoJogador } from './mobile/modoJogador.js';
import { ROTAS, MENUS, rotaPorId, rotaPorPath, normalizarPath, podeAcessar, grupoDoTopo } from './core/rotas.js';

// As telas NÃO são mais importadas aqui: js/core/rotas.js descreve cada uma e o
// roteador abaixo faz import() dinâmico na primeira visita (site mais leve no boot).
import { rtdb, rtdbRef, push, set, onValue, off, rtdbQuery, limitToLast, rtdbServerTimestamp } from './core/firebase.js';

const dom = {};
document.querySelectorAll('[id]').forEach(el => dom[el.id.replace(/-/g, '_')] = el);

// ?grimorio=importar sobrevive ao redirect do login Google (a URL volta sem query).
{
    const atalho = new URLSearchParams(window.location.search).get('grimorio');
    if (atalho) sessionStorage.setItem('kz-grimorio', atalho);
}

window.gatherAllCharacterData = gatherAllCharacterData;
window.preencherCacheTodosPersonagens = preencherCacheTodosPersonagens;
window.carregarPersonagensNoSeletor = carregarPersonagensNoSeletor;
window.handleCharacterSelect = handleCharacterSelect;

// Funções que outros módulos chamam via window e que agora vivem em módulos carregados
// sob demanda: estes "proxies" importam o módulo na primeira chamada.
window.renderMapTab = async () => (await carregarModulo('tabs/mapa')).renderMapaTab();
window.checkAndDiscoverCities = async (...args) => (await carregarModulo('tabs/colecao')).checkAndDiscoverCities(...args);
window.renderFichaEditor = async (...args) => (await carregarModulo('tabs/painelFichas')).renderFichaEditor(...args);

// --- FUNÇÃO GLOBAL DE RENDERIZAÇÃO DE PÁGINAS EM BRANCO ---
window.renderBlankPage = function (title) {
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));

    let target = document.getElementById('default-view');
    if (!target) {
        target = document.createElement('div');
        target.id = 'default-view';
        target.className = "h-full w-full flex flex-col items-center justify-center opacity-20 pointer-events-none select-none overflow-y-auto p-6";
        document.getElementById('content-container').appendChild(target);
    }

    target.classList.remove('hidden');
    target.innerHTML = `
        <i class="fas fa-tools text-[8rem] mb-6 text-slate-700"></i>
        <h2 class="font-cinzel text-4xl tracking-widest uppercase text-slate-500">${title}</h2>
        <p class="mt-4 text-xl uppercase tracking-tighter text-slate-600">Página em construção</p>
    `;
};

// ============================================================================
// ROTEADOR — URLs reais (History API) + módulos sob demanda
// Cada tela de js/core/rotas.js tem um caminho próprio (/mundo/deuses, /ficha/mochila…).
// `window.showTab(id)` continua existindo (o HTML e o modo jogador usam) e agora
// navega: troca a URL, ajusta menus/layout, importa o módulo e renderiza.
// ============================================================================
const modulosCarregados = new Map(); // 'tabs/mochila' -> módulo
let rotaAtual = null;
let grupoMenuAtual = null;
let geracaoNavegacao = 0;
window.rotaAtualId = () => rotaAtual?.id || null;

async function carregarModulo(caminho) {
    if (!caminho) return null;
    if (modulosCarregados.has(caminho)) return modulosCarregados.get(caminho);
    const promessa = import(`./${caminho}.js`);
    modulosCarregados.set(caminho, promessa);
    try {
        const mod = await promessa;
        modulosCarregados.set(caminho, mod);
        return mod;
    } catch (e) {
        modulosCarregados.delete(caminho);
        throw e;
    }
}

function aplicarLayout(rota) {
    const mainSidebar = document.getElementById('main-sidebar');
    const subMenuBar = document.getElementById('sub-menu-bar');
    const contentContainer = document.getElementById('content-container');
    const layout = rota.layout || 'padrao';

    if (mainSidebar) mainSidebar.classList.toggle('hidden', layout === 'inicio');
    if (subMenuBar) subMenuBar.classList.toggle('hidden', layout === 'inicio');
    if (contentContainer) {
        const semPadding = layout === 'inicio' || layout === 'cheio';
        contentContainer.classList.toggle('p-6', !semPadding);
        contentContainer.classList.toggle('p-0', semPadding);
        contentContainer.style.overflowY = layout === 'cheio' ? 'hidden' : '';
    }
}

function marcarBotaoAtivoNoSubMenu(rotaId) {
    document.querySelectorAll('#sub-menu-bar button').forEach(btn => {
        if (!btn.dataset.tabId) return;
        const ativo = btn.dataset.tabId === rotaId;
        btn.classList.toggle('bg-slate-800', ativo);
        btn.classList.toggle('border-amber-500', ativo);
        btn.classList.toggle('text-amber-500', ativo);
        btn.classList.toggle('border-transparent', !ativo);
        btn.classList.toggle('text-slate-400', !ativo);
        const i = btn.querySelector('i');
        if (i) { i.classList.toggle('text-amber-500', ativo); i.classList.toggle('text-slate-400', !ativo); }
    });
}

/** Garante que o menu lateral exibido corresponde ao grupo da rota. */
function sincronizarMenu(rota) {
    const grupo = rota.grupo;
    if (grupo !== grupoMenuAtual) {
        if (grupo === 'Ficha') window.openFichaPersonagemMenu(false);
        else window.setMasterContext(grupoDoTopo(rota), false);
        grupoMenuAtual = grupo;
    }
    marcarBotaoAtivoNoSubMenu(rota.id);
}

function mensagemNoContainer(target, html) {
    if (target) target.innerHTML = html;
}

async function navegar(idOuPath, { replace = false, semHistorico = false } = {}) {
    const rota = rotaPorId(idOuPath) || rotaPorPath(idOuPath);
    if (!rota) {
        console.warn('[rotas] rota desconhecida:', idOuPath);
        if (!rotaAtual) return navegar('inicio', { replace: true });
        return;
    }

    const acesso = podeAcessar(rota, { papel: globalState.userRole, isAdmin: globalState.isAdmin });
    if (!acesso.ok) {
        console.warn('[rotas] acesso negado:', rota.id, '-', acesso.motivo);
        alert(acesso.motivo);
        if (!rotaAtual) return navegar('inicio', { replace: true });
        // Volta a URL para a rota que já estava aberta
        history.replaceState({ rota: rotaAtual.id }, '', rotaAtual.path);
        return;
    }

    if (!semHistorico) {
        const atual = normalizarPath(location.pathname);
        if (atual !== rota.path) history[replace ? 'replaceState' : 'pushState']({ rota: rota.id }, '', rota.path);
        else if (!history.state?.rota) history.replaceState({ rota: rota.id }, '', rota.path);
    }

    localStorage.setItem('ultimaAbaAcessada', rota.id);
    rotaAtual = rota;
    document.title = `${rota.titulo || rota.label} · Imperiall World`;

    sincronizarMenu(rota);
    aplicarLayout(rota);

    // Esconde todas as abas e mostra o container da rota
    document.querySelectorAll('.tab-content').forEach(c => { c.classList.add('hidden'); c.classList.remove('active'); });
    document.getElementById('default-view')?.classList.add('hidden');

    const target = rota.container ? document.getElementById(rota.container) : null;
    if (rota.container && !target) { console.warn('[rotas] container ausente:', rota.container); return; }
    if (target) { target.classList.remove('hidden'); target.classList.add('active', 'h-full'); }

    if (rota.precisaPersonagem && !globalState.selectedCharacterId) {
        mensagemNoContainer(target, '<div class="flex h-full items-center justify-center text-slate-500"><p>Selecione um personagem na barra lateral para acessar.</p></div>');
        return;
    }

    const minhaGeracao = ++geracaoNavegacao;
    try {
        const primeiraVez = rota.modulo && !modulosCarregados.has(rota.modulo);
        if (primeiraVez && target && (rota.limpar || !target.firstElementChild)) {
            target.innerHTML = '<div class="flex h-full items-center justify-center text-slate-500 gap-3"><i class="fas fa-circle-notch fa-spin"></i><span class="text-xs uppercase tracking-widest font-bold">Carregando…</span></div>';
        }
        const mod = rota.modulo ? await carregarModulo(rota.modulo) : null;
        if (primeiraVez && rota.aoCarregar) { try { rota.aoCarregar(mod); } catch (e) { console.warn('[rotas] aoCarregar', rota.id, e); } }
        if (minhaGeracao !== geracaoNavegacao) return; // o usuário já foi para outra tela
        if (rota.limpar && target) target.innerHTML = '';
        await rota.render(mod, target);
    } catch (e) {
        console.error('[rotas] falha ao abrir', rota.id, e);
        mensagemNoContainer(target, `<div class="flex h-full items-center justify-center text-red-400 italic p-6 text-center border border-red-900/50 bg-red-900/10 rounded-xl m-6">Não foi possível abrir esta tela.<br><br><span class="text-xs font-mono">${escapeHTMLSeguro(e?.message || e)}</span></div>`);
    }
}

function escapeHTMLSeguro(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/** API pública (compatível com o antigo showTab(tabId)). */
window.showTab = function (tabId, opcoes) { return navegar(tabId, opcoes); };
window.navegarPara = (idOuPath, opcoes) => navegar(idOuPath, opcoes);

/** Reabre a rota atual (ex.: trocou de personagem). */
function rerenderizarRotaAtual() {
    if (rotaAtual) return navegar(rotaAtual.id, { semHistorico: true });
}

// Voltar/avançar do navegador
window.addEventListener('popstate', () => {
    if (!globalState.currentUser) return;
    const rota = rotaPorPath(location.pathname);
    if (rota) navegar(rota.id, { semHistorico: true });
});

// --- AUTENTICAÇÃO E LOGIN (Google via Supabase) ---
// Não há mais cadastro por e-mail/senha: a conta nasce no 1º login com Google e o
// perfil rpg_users/{uid} é criado em garantirPerfil(). O admin vincula contas
// antigas em Painel Admin → Controle de Usuários.
document.getElementById('btn-login-google')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-login-google');
    try {
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Abrindo o Google...'; }
        await signInWithGoogle(auth);
    } catch (err) {
        alert("Erro no login: " + err.message);
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fab fa-google mr-2"></i> Entrar com Google'; }
    }
});

dom.btn_logout?.addEventListener('click', () => signOut(auth));

// Perfil em rpg_users. Se não existe: pode ser (a) 1º login de verdade ou (b) conta
// que o admin acabou de vincular a um UID antigo — nesse caso o JWT ainda não traz o
// firebase_uid; um refresh da sessão troca o uid e o onAuthStateChanged roda de novo.
let tentouRefreshSessao = false;
async function garantirPerfil(user) {
    const userRef = doc(db, 'rpg_users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) return snap.data();

    if (!user.firebase_uid && !tentouRefreshSessao) {
        tentouRefreshSessao = true;
        try {
            const { data } = await supabase.auth.refreshSession();
            const novoUid = data?.user?.app_metadata?.firebase_uid;
            if (novoUid && novoUid !== user.uid) return null; // onAuthStateChanged vai reemitir com o uid antigo
        } catch (e) { console.warn('[Auth] refresh da sessão:', e); }
    }

    const perfil = {
        email: (user.email || '').toLowerCase(),
        nome: user.displayName || (user.email || '').split('@')[0],
        fotoUrl: user.photoURL || null,
        role: 'jogador',
        registroAtivo: true,
        authId: user.supabaseId || user.uid,
        provedor: 'google',
        criadoEm: serverTimestamp()
    };
    await setDoc(userRef, perfil);
    return perfil;
}

// --- ARQUITETURA DE MENUS ---
// Derivada de js/core/rotas.js (MENUS lista ids de rotas por grupo). Cada item do menu
// chama window.showTab(id), que navega pela URL real da rota.
const itemDeMenu = (id) => {
    const rota = rotaPorId(id);
    if (!rota) return null;
    return { id: rota.id, icon: rota.icone, label: rota.label, papel: rota.papel, render: () => window.showTab(rota.id) };
};
const MASTER_ARCHITECTURE = Object.fromEntries(
    Object.entries(MENUS).filter(([g]) => g !== 'Ficha').map(([grupo, ids]) => [grupo, ids.map(itemDeMenu).filter(Boolean)])
);
// Atalho "Ficha de Personagem" no menu Ao Jogador: abre a ficha e troca para o menu da ficha
MASTER_ARCHITECTURE['Ao Jogador'] = MASTER_ARCHITECTURE['Ao Jogador'].map(it =>
    it.id === 'painel-fichas' ? { ...it, icon: 'fa-id-card', label: 'Ficha de Personagem' } : it
);

// --- AS ABAS DA FICHA ---
const FICHA_TABS = MENUS['Ficha'].map(itemDeMenu).filter(Boolean);

// Modo jogador (celular): só as abas da ficha, numa barra inferior. Ver js/mobile/modoJogador.js
iniciarModoJogador(FICHA_TABS);

window.openFichaPersonagemMenu = function (autoClick = true) {
    localStorage.setItem('ultimoMenuAcessado', 'Ficha'); // Salva o menu no cache
    grupoMenuAtual = 'Ficha';
    populateSidebar(FICHA_TABS, true);
    // Visual do topo: "Ao Jogador" fica ativo
    pintarBotoesDoTopo('Ao Jogador');

    if (autoClick) window.showTab('painel-fichas');
};

/** Pinta o botão ativo do menu superior (cores especiais para Mestre/Admin). */
function pintarBotoesDoTopo(menuName) {
    document.querySelectorAll('#global-top-nav button.master-nav-btn').forEach(b => {
        const txt = b.textContent.trim();
        const isActive = txt.startsWith(menuName);

        b.classList.remove('bg-amber-600', 'text-black', 'border-amber-500', 'bg-red-600', 'bg-purple-500', 'bg-purple-400', 'border-purple-300', 'border-red-500', 'shadow-inner');

        if (!isActive) {
            b.classList.add('bg-slate-800');
            if (txt.includes('Mestre')) {
                b.classList.add('text-red-500', 'border-red-900/50');
                b.classList.remove('text-amber-500', 'text-slate-300', 'border-slate-700');
            } else if (txt.includes('Admin')) {
                b.classList.add('text-purple-400', 'border-purple-900/50');
                b.classList.remove('text-amber-500', 'text-slate-300', 'border-slate-700');
            } else {
                b.classList.add('text-slate-300', 'border-slate-700');
                b.classList.remove('text-amber-500', 'text-red-500', 'text-purple-400');
            }
        } else {
            b.classList.remove('bg-slate-800', 'text-slate-300', 'text-red-500', 'text-purple-400', 'border-slate-700', 'border-red-900/50', 'border-purple-900/50');
            b.classList.add('text-black', 'shadow-inner');
            if (txt.includes('Mestre')) b.classList.add('bg-red-600', 'border-red-500');
            else if (txt.includes('Admin')) b.classList.add('bg-purple-400', 'border-purple-300');
            else b.classList.add('bg-amber-600', 'border-amber-500');
        }
    });
}

window.setMasterContext = function (menuName, autoClick = true) {
    if (!MASTER_ARCHITECTURE[menuName]) menuName = 'Início';
    localStorage.setItem('ultimoMenuAcessado', menuName);
    grupoMenuAtual = menuName;
    pintarBotoesDoTopo(menuName);
    populateSidebar(MASTER_ARCHITECTURE[menuName], false);

    if (autoClick) {
        // Abre a primeira tela do grupo que o papel atual pode ver
        const primeira = MASTER_ARCHITECTURE[menuName].find(it => podeAcessar(rotaPorId(it.id), { papel: globalState.userRole, isAdmin: globalState.isAdmin }).ok);
        if (primeira) window.showTab(primeira.id);
    }
};

function populateSidebar(subAbaArray, isFichaMenu = false) {
    const sidebar = document.getElementById('sub-menu-bar');
    if (!sidebar) return;
    sidebar.innerHTML = '';

    if (isFichaMenu) {
        const backBtn = document.createElement('button');
        backBtn.className = "w-full h-12 flex items-center justify-start px-4 bg-red-900/10 text-red-500 hover:bg-red-900/30 transition-all border-l-4 border-red-500 shrink-0 mb-2";
        backBtn.innerHTML = `
            <i class="fas fa-arrow-left text-lg w-6 text-center"></i>
            <span class="ml-3 font-bold uppercase tracking-widest text-[10px]">Voltar ao Menu</span>
        `;
        backBtn.onclick = () => window.setMasterContext('Ao Jogador');
        sidebar.appendChild(backBtn);

        const div = document.createElement('div');
        div.className = "w-[80%] h-px bg-slate-800 mb-2 shrink-0 mx-auto";
        sidebar.appendChild(div);
    }

    const contexto = { papel: globalState.userRole, isAdmin: globalState.isAdmin };
    subAbaArray.forEach(subAba => {
        // Só mostra o que o papel atual pode abrir (a rota também é protegida em navegar())
        if (!podeAcessar(rotaPorId(subAba.id), contexto).ok) return;

        const btn = document.createElement('button');
        btn.dataset.tabId = subAba.id;
        const rota = rotaPorId(subAba.id);
        if (rota?.path) btn.title = rota.path;
        btn.className = "w-full h-11 flex items-center justify-start px-4 text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-all border-l-4 border-transparent shrink-0";
        btn.innerHTML = `
            <i class="fas ${subAba.icon} text-[1.1rem] transition-colors w-6 text-center shrink-0"></i>
            <span class="ml-3 font-bold uppercase tracking-widest text-[10px] whitespace-nowrap overflow-hidden text-ellipsis">${subAba.label}</span>
        `;
        btn.onclick = () => {
            document.getElementById('default-view')?.classList.add('hidden');
            marcarBotaoAtivoNoSubMenu(subAba.id);
            subAba.render();
        };
        sidebar.appendChild(btn);
    });
}

// Vincula cliques no Menu Superior
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.master-nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const text = e.currentTarget.textContent.trim();
            let targetContext = 'Início';
            if (text.includes('Mundo')) targetContext = 'O Mundo';
            if (text.includes('Manual')) targetContext = 'Manual e Regras';
            if (text.includes('Mestre')) targetContext = 'Ao Mestre';
            if (text.includes('Admin')) targetContext = 'Painel Admin';
            if (text.includes('Jogador')) targetContext = 'Ao Jogador';
            if (text.includes('Atualizações')) targetContext = 'Atualizações';

            window.setMasterContext(targetContext);
        });
    });
});

/** Rota inicial após o login: URL atual → destino guardado antes do login Google →
 *  atalho ?grimorio → última tela visitada → Início. */
function rotaInicial() {
    const posLogin = sessionStorage.getItem('kz-rota-pos-login');
    if (posLogin) {
        sessionStorage.removeItem('kz-rota-pos-login');
        const r = rotaPorPath(posLogin);
        if (r) return r.id;
    }

    if (new URLSearchParams(window.location.search).get('grimorio') || sessionStorage.getItem('kz-grimorio')) return 'criar-historias';

    const daUrl = rotaPorPath(location.pathname);
    if (daUrl) return daUrl.id;

    const ultima = rotaPorId(localStorage.getItem('ultimaAbaAcessada'));
    return ultima ? ultima.id : 'inicio';
}

// Inicialização Principal
onAuthStateChanged(auth, async (user) => {
    if (user) {
        globalState.currentUser = user;
        globalState.isAdmin = (user.email || '').toLowerCase() === ADMIN_EMAIL;

        // --- 1. PERFIL E CARGO (rpg_users) ---
        let role = 'jogador'; // Padrão de segurança

        try {
            const perfil = await garantirPerfil(user);
            if (perfil === null) return; // sessão trocou de uid (vínculo com conta antiga); o callback reexecuta
            role = perfil.role || 'jogador';

            // O e-mail do ADMIN_EMAIL (state.js) é sempre admin; cargo 'admin' no perfil também vale.
            if (globalState.isAdmin || role === 'admin') {
                role = 'admin';
                globalState.isAdmin = true;
            }

            globalState.userRole = role; // Guarda no estado global
        } catch (err) {
            console.error("Erro ao buscar permissões do utilizador:", err);
        }

        // Manipula visualmente os botões
        const btnAoMestre = Array.from(document.querySelectorAll('.master-nav-btn')).find(b => b.textContent.trim().includes('Mestre'));
        const btnAdmin = Array.from(document.querySelectorAll('.master-nav-btn')).find(b => b.textContent.trim().includes('Admin'));

        // CONTROLE DO BOTÃO MESTRE
        if (btnAoMestre) {
            if (role === 'mestre' || role === 'admin') {
                btnAoMestre.classList.remove('hidden');
                btnAoMestre.classList.add('text-red-500', 'border-red-900/50');
                btnAoMestre.classList.remove('text-slate-300', 'border-slate-700');
            } else {
                btnAoMestre.classList.add('hidden');
            }
        }

        // CONTROLE DO BOTÃO ADMIN (Só você o vê!)
        if (btnAdmin) {
            if (role === 'admin') {
                btnAdmin.classList.remove('hidden');
                // Adiciona o brilho épico que pediu
                btnAdmin.classList.add('text-purple-400', 'border-purple-500/50', 'shadow-[0_0_15px_rgba(168,85,247,0.4)]');
                btnAdmin.classList.remove('text-slate-300', 'border-slate-700');
            } else {
                btnAdmin.classList.add('hidden');
            }
        }
        // --- FIM DA VERIFICAÇÃO DE ACESSO ---

        if (dom.auth_view) dom.auth_view.classList.add('hidden');
        if (dom.app_view) dom.app_view.classList.remove('hidden');
        if (dom.app_view) dom.app_view.classList.add('flex');

        await loadCache();
        await preencherCachesEstaticos();
        initWorldHeader();
        await preencherCacheTodosPersonagens();
        await carregarPersonagensNoSeletor(user);

        window.renderSidebarDice(); // Renderiza os dados físicos na lateral

        // Os listeners das abas da ficha (mochila, constelação, oficina, extração) são
        // ligados pelo roteador na primeira vez que cada módulo é carregado (rotas.js → aoCarregar).

        // Abre a tela pedida pela URL (ou a última visitada); o menu lateral acompanha a rota.
        // `replace` para não duplicar a entrada no histórico.
        await navegar(rotaInicial(), { replace: true });

        // Celular / preferência salva: entra no modo jogador (shell só com a ficha)
        setTimeout(() => restaurarModoJogador(), 60);

    } else {
        globalState.currentUser = null;
        globalState.isAdmin = false;
        if (dom.auth_view) dom.auth_view.classList.remove('hidden');
        if (dom.app_view) dom.app_view.classList.add('hidden');
        if (dom.app_view) dom.app_view.classList.remove('flex');
        globalState.selectedCharacterId = null;
        globalState.selectedCharacterData = null;
        globalState.cache.personagens.clear();
        globalState.cache.all_personagens.clear();
        rotaAtual = null;
        grupoMenuAtual = null;
    }
});

// --- ROLAGEM DE DADOS NA SIDEBAR LATERAL ---
window.renderSidebarDice = function () {
    const c = document.getElementById('sidebar-dice-area');
    if (!c) return;
    const dice = [
        { id: 'd4', sides: 4, label: 'D4' },
        { id: 'd6', sides: 6, label: 'D6' },
        { id: 'd8', sides: 8, label: 'D8' },
        { id: 'd10', sides: 10, label: 'D10' },
        { id: 'd12', sides: 12, label: 'D12' },
        { id: 'd20', sides: 20, label: 'D20' },
        { id: 'd100', sides: 100, label: 'D100' },
        { id: 'moeda', sides: 2, label: 'Moeda' }
    ];
    c.innerHTML = dice.map(d => `<button onclick="window.rollDiceSidebar('${d.id}', ${d.sides}, '${d.label}')" class="bg-slate-800 hover:bg-amber-600 border border-slate-700 hover:border-amber-500 text-slate-300 hover:text-black font-bold text-[9px] h-8 rounded transition-colors shadow flex items-center justify-center cursor-pointer">${d.label}</button>`).join('');
};

// window.rollDiceSidebar = async function(id, sides, label) {
//     const charId = globalState.selectedCharacterId;
//     if (!charId) return alert("Selecione um personagem primeiro para rolar dados!");

//     const result = id === 'moeda' ? (Math.random() < 0.5 ? 'Cara' : 'Coroa') : Math.floor(Math.random() * sides) + 1;
//     const novoLog = { dado: label, valor: result, timestamp: Date.now() };

//     const ficha = globalState.selectedCharacterData.ficha;
//     const logsAtuais = ficha.log_rolagens || [];
//     logsAtuais.unshift(novoLog);
//     if (logsAtuais.length > 50) logsAtuais.pop();
//     ficha.log_rolagens = logsAtuais;

//     window.renderSidebarDiceLog();

//     try {
//         await updateDoc(doc(db, "rpg_fichas", charId), {
//             [`rolagens.${id}`]: result,
//             log_rolagens: logsAtuais
//         });
//     } catch(e) { console.error("Erro ao rolar:", e); }
// };

// window.renderSidebarDiceLog = function() {
//     const container = document.getElementById('sidebar-dice-log');
//     if (!container) return;
//     const logs = globalState.selectedCharacterData?.ficha?.log_rolagens || [];

//     if (logs.length === 0) {
//         container.innerHTML = '<div class="text-slate-600 italic text-center text-[9px] py-6">Nenhuma rolagem feita ainda.</div>';
//         return;
//     }

//     container.innerHTML = logs.slice(0, 15).map(log => `
//         <div class="flex justify-between items-center border-b border-slate-800/50 pb-1 mb-1">
//             <span class="text-[8px] text-slate-500">${new Date(log.timestamp).toLocaleTimeString('pt-BR')}</span>
//             <span class="text-slate-300 font-bold text-[9px]">${log.dado}</span>
//             <span class="text-amber-400 font-black text-xs">${log.valor}</span>
//         </div>
//     `).join('');
// };

// --- GERENCIAMENTO DE CACHES E ATUALIZAÇÃO LATERAL ---
async function loadCache() {
    ['players', 'mobs', 'personagens', 'all_personagens', 'npcs'].forEach(key => {
        if (!globalState.cache[key]) globalState.cache[key] = new Map();
        else globalState.cache[key].clear();
    });

    try {
        const qP = query(collection(db, "rpg_fichas"));
        const snapP = await getDocs(qP);
        snapP.forEach(d => {
            const data = { id: d.id, type: 'player', collection: 'rpg_fichas', ...d.data() };
            globalState.cache.players.set(d.id, data);
            globalState.cache.all_personagens.set(d.id, data);
            if (globalState.isAdmin || data.jogadorUid === globalState.currentUser?.uid) {
                globalState.cache.personagens.set(d.id, data);
            }
        });

        const qM = query(collection(db, "rpg_fichasNPCMonstros"));
        const snapM = await getDocs(qM);
        snapM.forEach(d => globalState.cache.mobs.set(d.id, { id: d.id, type: 'monster', collection: 'rpg_fichasNPCMonstros', ...d.data() }));

        const qN = query(collection(db, "rpg_Npcs"));
        const snapN = await getDocs(qN);
        snapN.forEach(d => globalState.cache.npcs.set(d.id, { id: d.id, type: 'npc', collection: 'rpg_Npcs', ...d.data() }));

    } catch (e) { console.error("Erro no loadCache:", e); }
}

async function preencherCachesEstaticos() {
    const mapasNecessarios = [
        'profissoes', 'receitas', 'armasEspirituais', 'habilidadesEspirito',
        'pets', 'habilidadesPet', 'mobs', 'lojas', 'buildings', 'allies', 'allItems',
        'itemConfig', 'shopTiers', 'itemTiers', 'racas', 'classes', 'subclasses',
        'habilidades', 'efeitos', 'tiposItens', 'setsEspeciais'
    ];

    mapasNecessarios.forEach(key => {
        if (!globalState.cache[key]) globalState.cache[key] = new Map();
    });

    const cargas = [
        { nome: 'rpg_item_tiers', mapa: globalState.cache.itemTiers },
        { nome: 'rpg_racas', mapa: globalState.cache.racas },
        { nome: 'rpg_classes', mapa: globalState.cache.classes },
        { nome: 'rpg_subclasses', mapa: globalState.cache.subclasses },
        { nome: 'rpg_habilidades', mapa: globalState.cache.habilidades },
        { nome: 'rpg_efeitosGerais', mapa: globalState.cache.efeitos },
        { nome: 'rpg_itemTipos', mapa: globalState.cache.tiposItens },
        { nome: 'rpg_itensCraftados', mapa: globalState.cache.receitas },
        { nome: 'rpg_profissoes', mapa: globalState.cache.profissoes },
        { nome: 'rpg_armasEspirituais', mapa: globalState.cache.armasEspirituais },
        { nome: 'rpg_habilidadesEspirito', mapa: globalState.cache.habilidadesEspirito },
        { nome: 'rpg_pets', mapa: globalState.cache.pets },
        { nome: 'rpg_habilidadesPet', mapa: globalState.cache.habilidadesPet },
        { nome: 'rpg_fichasNPCMonstros', mapa: globalState.cache.mobs },
        { nome: 'rpg_estabelecimentos_templates', mapa: globalState.cache.buildings },
        { nome: 'rpg_aliados_templates', mapa: globalState.cache.allies },
        { nome: 'rpg_itensCadastrados', mapa: globalState.cache.allItems },
        { nome: 'rpg_lojas', mapa: globalState.cache.lojas },
        { nome: 'rpg_balanceamento_itens_precos_geral', mapa: globalState.cache.itemConfig },
        { nome: 'rpg_shop_tiers', mapa: globalState.cache.shopTiers },
        { nome: 'setsEspeciais', mapa: globalState.cache.setsEspeciais }
    ];

    await Promise.all(cargas.map(async (item) => {
        if (item.mapa.size > 0) return;
        try {
            const q = query(collection(db, item.nome));
            const snap = await getDocs(q);
            snap.forEach(d => item.mapa.set(d.id, { id: d.id, ...d.data() }));
        } catch (e) { }
    }));

    if (globalState.cache.itens.size === 0) {
        const loadItens = async (col) => (await getDocs(query(collection(db, col)))).forEach(d => {
            if (!globalState.cache.itens.has(d.id)) globalState.cache.itens.set(d.id, { id: d.id, ...d.data() });
        });
        await Promise.all([loadItens('rpg_itensCadastrados'), loadItens('rpg_itensMochila')]);
    }

    if (!globalState.cache.tabela_xp) {
        const d = await getDoc(doc(db, "rpg_configuracoes", "tabela_xp"));
        if (d.exists()) globalState.cache.tabela_xp = d.data();
    }

    if (!globalState.cache.tabelaXpEspirito) {
        try { const d = await getDoc(doc(db, "rpg_tabelaXpEspirito", "padrao")); if (d.exists()) globalState.cache.tabelaXpEspirito = d.data(); } catch (e) { }
    }

    if (!globalState.cache.tabelaXpPet) {
        try { const d = await getDoc(doc(db, "rpg_tabelaXpPet", "padrao")); if (d.exists()) globalState.cache.tabelaXpPet = d.data(); } catch (e) { }
    }
}

async function preencherCacheTodosPersonagens() {
    if (globalState.cache.all_personagens.size > 0) return;
    (await getDocs(query(collection(db, "rpg_fichas"), orderBy("nome")))).forEach(d => globalState.cache.all_personagens.set(d.id, { id: d.id, ...d.data() }));
}

async function gatherAllCharacterData(charId) {
    const data = {
        ficha: null, raca: {}, classe: {}, subclasse: {},
        itensEquipados: [], bonusItens: createBonusObject(),
        tabelaXP: globalState.cache.tabela_xp || {}, constellationTemplate: null
    };

    const charFullData = globalState.cache.all_personagens.get(charId);
    if (!charFullData) throw new Error("Ficha não encontrada");

    data.ficha = charFullData;
    if (charFullData.racaId) data.raca = globalState.cache.racas.get(charFullData.racaId) || {};
    if (charFullData.classeId) data.classe = globalState.cache.classes.get(charFullData.classeId) || {};
    if (charFullData.subclasseId) data.subclasse = globalState.cache.subclasses.get(charFullData.subclasseId) || {};

    if (charFullData.classeId) {
        try { const snap = await getDoc(doc(db, "rpg_constelacoes_templates", charFullData.classeId)); if (snap.exists()) data.constellationTemplate = snap.data(); } catch (e) { }
    }

    const equipMap = (charFullData.ficha && charFullData.ficha.equipamentos) ? charFullData.ficha.equipamentos : (charFullData.equipamentos || {});

    Object.values(equipMap).filter(id => id).forEach(id => {
        const item = globalState.cache.itens.get(id);
        if (item) {
            data.itensEquipados.push(item);
            data.bonusItens.atk += Number(item.atk_base || 0);
            data.bonusItens.def += Number(item.def_base || 0);
            data.bonusItens.eva += Number(item.eva_base || 0);

            ['hpMax', 'mpMax', 'iniciativa', 'movimento', 'apMax'].forEach(k => {
                const baseKey = k === 'apMax' ? 'ap_base' : (k === 'hpMax' ? 'hp_base' : (k === 'mpMax' ? 'mp_base' : `${k}_base`));
                data.bonusItens[k] += Number(item[baseKey] || 0);
            });

            if (item.efeitos_especiais) {
                for (const eid in item.efeitos_especiais) {
                    const val = Number(item.efeitos_especiais[eid] || 0);
                    const eff = globalState.cache.efeitos.get(eid);
                    if (eff) {
                        const map = { hp: 'hpMax', mp: 'mpMax', iniciativa: 'iniciativa', velocidade: 'movimento', movimento: 'movimento', ap: 'apMax', atk: 'atk', def: 'def', eva: 'eva' };
                        const k = map[eff.tipoNome?.toLowerCase()];
                        if (k) data.bonusItens[k] += val;
                    }
                }
            }
        }

    });
    // === INSERÇÃO DOS BÔNUS DOS SETS DE EQUIPAMENTO ===
    if (globalState.cache.setsEspeciais && globalState.cache.setsEspeciais.size > 0) {
        globalState.cache.setsEspeciais.forEach(set => {
            let contadorPecas = 0;

            // Percorre todos os itens atualmente vestidos pelo aventureiro
            data.itensEquipados.forEach(item => {
                if (item && item.nome && item.nome.toLowerCase().includes(set.sufixo.toLowerCase())) {
                    contadorPecas++;
                }
            });

            // Se alcançar a quantidade necessária do conjunto, incrementa os bónus estruturais
            if (contadorPecas >= set.pecasNecessarias) {
                data.bonusItens.hpMax += Number(set.bonus?.hp || 0);
                data.bonusItens.mpMax += Number(set.bonus?.mp || 0);
                data.bonusItens.atk += Number(set.bonus?.atk || 0);
                data.bonusItens.def += Number(set.bonus?.def || 0);
                data.bonusItens.eva += Number(set.bonus?.eva || 0);
                data.bonusItens.apMax += Number(set.bonus?.apMax || 0);
                data.bonusItens.movimento += Number(set.bonus?.movimento || 0);
                data.bonusItens.iniciativa += Number(set.bonus?.iniciativa || 0);
            }
        });
    }

    return data;
}

// --- SELETOR DE PERSONAGEM E SINC ---
async function carregarPersonagensNoSeletor(user) {
    const select = document.getElementById('character-select');
    if (!select) return;

    select.innerHTML = '<option value="">-- Carregando... --</option>';
    globalState.cache.personagens.clear();

    globalState.cache.all_personagens.forEach((char, id) => {
        if (globalState.isAdmin || char.jogadorUid === user.uid) {
            globalState.cache.personagens.set(id, char);
        }
    });

    select.innerHTML = '<option value="">-- Selecione um Personagem --</option>';
    [...globalState.cache.personagens.values()].sort((a, b) => (a.nome || '').localeCompare(b.nome)).forEach(c => {
        select.add(new Option(`${c.nome} (${c.jogador || '???'})`, c.id));
    });

    const lastId = localStorage.getItem('personagemAtivoId');
    if (lastId && globalState.cache.personagens.has(lastId)) {
        select.value = lastId;
        await handleCharacterSelect(lastId);
    } else {
        handleCharacterSelect("");
    }
}

if (document.getElementById('character-select')) {
    document.getElementById('character-select').addEventListener('change', (e) => handleCharacterSelect(e.target.value));
}

let unsubscribeChar = null;
let unsubscribeSessions = null;

function handleCharacterSelect(id) {
    if (unsubscribeChar) {
        unsubscribeChar();
        unsubscribeChar = null;
    }

    // NOVO: Gatilho imediato que zera a tela antes do novo personagem carregar
    if (typeof window.resetHubChat === 'function') window.resetHubChat();

    updateCharacterSessions(id);

    // Se o usuário selecionou "-- Selecione um Personagem --" (Vazio)
    if (!id) {
        globalState.selectedCharacterId = null;
        globalState.selectedCharacterData = null;
        localStorage.removeItem('personagemAtivoId');
        renderHeaderWidget();
        if (window.updateGlobalBars) window.updateGlobalBars();

        // Sem personagem: as abas da ficha voltam a mostrar o aviso (ou a lista de fichas)
        if (rotaAtual?.grupo === 'Ficha') rerenderizarRotaAtual();
        return;
    }

    // Se o usuário escolheu um personagem válido
    globalState.selectedCharacterId = id;
    localStorage.setItem('personagemAtivoId', id);

    unsubscribeChar = onSnapshot(doc(db, "rpg_fichas", id), async (docSnap) => {
        if (docSnap.exists()) {
            const fichaAtualizada = { id: docSnap.id, ...docSnap.data() };
            globalState.cache.all_personagens.set(id, fichaAtualizada);

            globalState.selectedCharacterData = await gatherAllCharacterData(id);
            if (window.updateGlobalBars) window.updateGlobalBars();

            // Recarrega a aba da ficha que o usuário está vendo (a cada atualização da ficha).
            // Abas que redesenham o próprio esqueleto a cada chamada são re-renderizadas
            // pela rota; as demais seguem o mesmo caminho (render é idempotente nelas).
            const abaAtual = rotaAtual?.id;
            if (!abaAtual || rotaAtual.grupo !== 'Ficha') return;
            if (abaAtual === 'painel-fichas') {
                if (!document.getElementById('editor-nome')) window.renderFichaEditor(id);
                return;
            }
            const REATIVAS = new Set(['constelacao', 'arma-espiritual', 'meus-pets', 'itens-equipados', 'calculadora-atributos', 'mochila', 'minhas-habilidades', 'calculadora-combate', 'recursos-reputacao', 'comercio']);
            if (REATIVAS.has(abaAtual)) {
                if (abaAtual === 'comercio' && globalState.commerce) globalState.commerce.sellableCache = null;
                rerenderizarRotaAtual();
            }
        }
    });
}

// --- BARRAS GLOBAIS DE STATUS (LATERAL) ---
window.updateGlobalBars = function () {
    const charId = globalState.selectedCharacterId;
    if (!charId || !globalState.selectedCharacterData || !globalState.selectedCharacterData.ficha) {
        document.getElementById('sidebar-char-name').textContent = 'Selecione um Aventureiro';
        document.getElementById('sidebar-char-class').textContent = '---';
        document.getElementById('sidebar-char-subclass').textContent = '---';
        document.getElementById('sidebar-char-img').src = 'https://placehold.co/400x400/0f172a/d4af37?text=Sem+Foto';
        document.getElementById('sidebar-char-atk').textContent = '0';
        document.getElementById('sidebar-char-def').textContent = '0';
        document.getElementById('sidebar-char-eva').textContent = '0';
        return;
    }

    const ficha = globalState.selectedCharacterData.ficha;
    const atributos = ficha.atributosBasePersonagem || {};

    // Atualiza Foto, Nome, Classe e Subclasse
    const imgKey = ficha.imagemPrincipal;
    const imgUrl = (imgKey && ficha.imageUrls && ficha.imageUrls[imgKey]) ? ficha.imageUrls[imgKey] : 'https://placehold.co/400x400/0f172a/d4af37?text=Sem+Foto';
    document.getElementById('sidebar-char-img').src = imgUrl;

    document.getElementById('sidebar-char-name').textContent = ficha.nome || 'Sem Nome';
    document.getElementById('sidebar-char-class').textContent = globalState.selectedCharacterData.classe?.nome || 'Sem Classe';
    document.getElementById('sidebar-char-subclass').textContent = globalState.selectedCharacterData.subclasse?.nome || 'Sem Subc.';

    // Cálculo exato de status (usando a Calculadora Global do Painel de Fichas)
    const simulado = {
        ficha: ficha,
        raca: globalState.selectedCharacterData.raca,
        classe: globalState.selectedCharacterData.classe,
        subclasse: globalState.selectedCharacterData.subclasse,
        bonusItens: globalState.selectedCharacterData.bonusItens,
        constellationTemplate: globalState.selectedCharacterData.constellationTemplate
    };
    const pts = {
        atk: ficha.pontosDistribuidosAtk || 0,
        def: ficha.pontosDistribuidosDef || 0,
        eva: ficha.pontosDistribuidosEva || 0
    };

    // A função calculateMainStats busca TODOS os bônus e camadas automaticamente
    const stats = calculateMainStats(simulado, pts);
    const debuffFome = getFomeDebuffMultiplier(ficha);

    // Atualiza a trindade ATK/DEF/EVA no painel
    document.getElementById('sidebar-char-atk').textContent = Math.floor(stats.atk * debuffFome);
    document.getElementById('sidebar-char-def').textContent = Math.floor(stats.def * debuffFome);
    document.getElementById('sidebar-char-eva').textContent = Math.floor(stats.eva * debuffFome);

    // Cálculos Exatos de HP e MP usando os valores processados da calculadora
    const hpMax = stats.hpMax || 1;
    const hpExtraMax = Number(atributos.pontosHPExtraTotal) || 0;
    const hpShieldMax = Number(atributos.defesaCorporalNativaTotal) || 0;
    const hpAtual = ficha.hpPersonagemBase !== undefined ? Number(ficha.hpPersonagemBase) : hpMax;
    const hpExtraAtual = ficha.hpExtraAtual !== undefined ? Number(ficha.hpExtraAtual) : hpExtraMax;
    const hpShieldAtual = ficha.hpShieldAtual !== undefined ? Number(ficha.hpShieldAtual) : hpShieldMax;

    const mpMax = stats.mpMax || 1;
    const mpExtraMax = Number(atributos.pontosMPExtraTotal) || 0;
    const mpShieldMax = Number(atributos.defesaMagicaNativaTotal) || 0;
    const mpAtual = ficha.mpPersonagemBase !== undefined ? Number(ficha.mpPersonagemBase) : mpMax;
    const mpExtraAtual = ficha.mpExtraAtual !== undefined ? Number(ficha.mpExtraAtual) : mpExtraMax;
    const mpShieldAtual = ficha.mpShieldAtual !== undefined ? Number(ficha.mpShieldAtual) : mpShieldMax;

    const totalHpMax = hpMax + hpExtraMax + hpShieldMax;
    const totalHpAtual = Math.max(0, hpAtual + hpExtraAtual + hpShieldAtual);
    const totalMpMax = mpMax + mpExtraMax + mpShieldMax;
    const totalMpAtual = Math.max(0, mpAtual + mpExtraAtual + mpShieldAtual);

    const setWidth = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = `${pct}%`; };

    // Preenchimento Gráfico das 3 barras
    setWidth('hdr-hp-base', Math.min(100, Math.max(0, (hpAtual / hpMax) * 100)));
    setWidth('hdr-hp-extra', hpExtraMax > 0 ? Math.min(100, Math.max(0, (hpExtraAtual / hpExtraMax) * 100)) : 0);
    setWidth('hdr-hp-shield', hpShieldMax > 0 ? Math.min(100, Math.max(0, (hpShieldAtual / hpShieldMax) * 100)) : 0);

    setWidth('hdr-mp-base', Math.min(100, Math.max(0, (mpAtual / mpMax) * 100)));
    setWidth('hdr-mp-extra', mpExtraMax > 0 ? Math.min(100, Math.max(0, (mpExtraAtual / mpExtraMax) * 100)) : 0);
    setWidth('hdr-mp-shield', mpShieldMax > 0 ? Math.min(100, Math.max(0, (mpShieldAtual / mpShieldMax) * 100)) : 0);

    // Valores em Texto da soma completa
    const txtHpHdr = document.getElementById('hdr-hp-text');
    if (txtHpHdr) txtHpHdr.textContent = `${Math.floor(totalHpAtual)}/${Math.floor(totalHpMax)}`;

    const txtMpHdr = document.getElementById('hdr-mp-text');
    if (txtMpHdr) txtMpHdr.textContent = `${Math.floor(totalMpAtual)}/${Math.floor(totalMpMax)}`;

    // Fome
    const fomeExtra = Number(atributos.pontosFomeExtraTotal) || 0;
    const fomeMax = Math.floor(100 + fomeExtra);
    let fomeAtual = ficha.fomeAtual !== undefined ? Number(ficha.fomeAtual) : fomeMax;
    if (fomeAtual > fomeMax) fomeAtual = fomeMax;

    setWidth('bar-fome-fill', Math.max(0, Math.min(100, (fomeAtual / fomeMax) * 100)));
    const txtFomeHdr = document.getElementById('hdr-fome-text');
    if (txtFomeHdr) txtFomeHdr.textContent = `${Math.floor(fomeAtual)}/${fomeMax}`;
};

// ==========================================
// --- HUB VTT: CHAT E DADOS POR SESSÃO ---
// ==========================================
let currentHubTab = 'hub-dice';
let activeChatRef = null;

// Função de limpeza absoluta de interface
window.resetHubChat = function () {
    // 1. Desliga o rádio do banco de dados
    if (activeChatRef) {
        off(activeChatRef);
        activeChatRef = null;
    }

    // 2. Limpa a memória local das mensagens
    globalState.currentChatLogs = [];

    // 3. Oculta todos os avisos de mensagens não lidas
    ['hub-dice', 'hub-chat', 'hub-master', 'hub-whisper'].forEach(tab => {
        const badge = document.getElementById(`badge-${tab}`);
        if (badge) badge.classList.add('hidden');
    });

    // 4. Limpa a barra lateral
    renderHubMessages();

    // 5. Tenta limpar a aba grande se ela estiver aberta no fundo
    const logGrande = document.getElementById('log-lista');
    if (logGrande) logGrande.innerHTML = '<p class="text-slate-500 text-sm italic">Nenhuma rolagem ou sessão ativa.</p>';
};

window.switchHubTab = function (tabId) {
    currentHubTab = tabId;

    // Identificador único de quem está lendo (Personagem ou Mestre)
    const watcherId = globalState.selectedCharacterId || (globalState.isAdmin ? 'master' : 'unknown');

    // Salva o momento exato em que o usuário abriu esta aba
    localStorage.setItem(`chatRead_${watcherId}_${tabId}`, Date.now());

    document.querySelectorAll('.hub-tab-btn').forEach(btn => {
        if (btn.dataset.target === tabId) {
            btn.classList.add('active');
            const badge = btn.querySelector('span');
            if (badge) badge.classList.add('hidden');
        } else {
            btn.classList.remove('active');
        }
    });

    document.getElementById('hub-footer-dice')?.classList.toggle('hidden', tabId !== 'hub-dice');
    document.getElementById('hub-footer-chat')?.classList.toggle('hidden', tabId !== 'hub-chat' && tabId !== 'hub-master');
    document.getElementById('hub-footer-whisper')?.classList.toggle('hidden', tabId !== 'hub-whisper');

    const inputChat = document.getElementById('hub-chat-input');
    if (inputChat) inputChat.placeholder = tabId === 'hub-master' ? "Aviso do Mestre..." : "Enviar para todos...";

    renderHubMessages();
};

window.sendHubMessage = async function (type) {
    if (!globalState.selectedCharacterId && !globalState.isAdmin) return alert("Selecione um personagem.");
    if (!globalState.activeSessionId || globalState.activeSessionId === 'world') return alert("Selecione uma Mesa na sessão para usar o chat.");
    if (type === 'mestre' && !globalState.isAdmin) return alert("Apenas o Mestre pode mandar avisos globais.");

    let inputEl, text, targetId = null, targetName = null;

    if (type === 'whisper') {
        inputEl = document.getElementById('hub-whisper-input');
        const sel = document.getElementById('hub-whisper-target');
        targetId = sel?.value;
        if (!targetId) return alert("Selecione para quem deseja sussurrar.");
        targetName = sel.options[sel.selectedIndex].text;
    } else {
        inputEl = document.getElementById('hub-chat-input');
    }

    text = inputEl?.value.trim();
    if (!text) return;

    let remetenteId = "master"; let remetenteNome = "Mestre";
    if (globalState.selectedCharacterData && globalState.selectedCharacterData.ficha) {
        remetenteId = globalState.selectedCharacterId;
        remetenteNome = globalState.selectedCharacterData.ficha.nome;
    }

    const payload = {
        tipo: type,
        remetenteId,
        remetenteNome,
        mensagem: text,
        timestamp: rtdbServerTimestamp()
    };

    if (type === 'whisper') { payload.destinatarioId = targetId; payload.destinatarioNome = targetName; }
    inputEl.value = '';

    try {
        const chatRef = rtdbRef(rtdb, `session_chats/${globalState.activeSessionId}`);
        const newMsgRef = push(chatRef);
        await set(newMsgRef, payload);
    } catch (e) {
        console.error("Erro ao enviar:", e); alert("Erro ao enviar mensagem.");
    }
};

window.listenToSessionChat = function (sessionId) {
    if (activeChatRef) {
        off(activeChatRef);
        activeChatRef = null;
    }

    globalState.currentChatLogs = [];
    renderHubMessages();

    if (!sessionId || sessionId === 'world') return;

    const baseRef = rtdbRef(rtdb, `session_chats/${sessionId}`);
    activeChatRef = rtdbQuery(baseRef, limitToLast(100));

    onValue(activeChatRef, (snapshot) => {
        const data = snapshot.val();
        const logs = [];

        if (data) {
            Object.keys(data).forEach(key => logs.push({ id: key, ...data[key] }));
            logs.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        }

        // LÓGICA DE NOTIFICAÇÕES PERSISTENTES
        const watcherId = globalState.selectedCharacterId || (globalState.isAdmin ? 'master' : 'unknown');
        const latestTimes = { 'hub-dice': 0, 'hub-chat': 0, 'hub-master': 0, 'hub-whisper': 0 };

        // Descobre a hora da última mensagem de CADA aba
        logs.forEach(d => {
            let targetAba = '';
            if (d.tipo === 'dice') targetAba = 'hub-dice';
            else if (d.tipo === 'geral') targetAba = 'hub-chat';
            else if (d.tipo === 'mestre') targetAba = 'hub-master';
            else if (d.tipo === 'whisper') {
                if (globalState.isAdmin || d.destinatarioId === watcherId || d.remetenteId === watcherId) targetAba = 'hub-whisper';
            }
            if (targetAba && d.timestamp > latestTimes[targetAba]) {
                latestTimes[targetAba] = d.timestamp;
            }
        });

        // Compara com o que o usuário leu no localStorage
        ['hub-dice', 'hub-chat', 'hub-master', 'hub-whisper'].forEach(tab => {
            const badge = document.getElementById(`badge-${tab}`);
            if (!badge) return;

            if (tab === currentHubTab) {
                // Se a aba está aberta agora, atualiza a data de leitura e esconde a bolinha
                localStorage.setItem(`chatRead_${watcherId}_${tab}`, Date.now());
                badge.classList.add('hidden');
            } else if (latestTimes[tab] > 0) {
                // Se não está aberta, verifica se há mensagens novas depois da última leitura
                const lastRead = Number(localStorage.getItem(`chatRead_${watcherId}_${tab}`) || 0);
                if (latestTimes[tab] > lastRead) {
                    badge.classList.remove('hidden'); // TEM NOVIDADE!
                } else {
                    badge.classList.add('hidden'); // TUDO LIDO!
                }
            }
        });

        globalState.currentChatLogs = logs.reverse();
        renderHubMessages();
    });
};

function renderHubMessages() {
    const container = document.getElementById('hub-log-container');
    if (!container) return;

    if (!globalState.activeSessionId || globalState.activeSessionId === 'world') {
        container.innerHTML = '<div class="text-slate-600 italic text-center text-[9px] py-6 px-4">Selecione uma Sessão na barra inferior para acessar o Chat e as Rolagens conjuntas.</div>';
        return;
    }

    const logs = globalState.currentChatLogs || [];
    const watcherId = globalState.selectedCharacterId || (globalState.isAdmin ? 'master' : 'unknown');

    const filteredLogs = logs.filter(log => {
        if (currentHubTab === 'hub-dice') return log.tipo === 'dice';
        if (currentHubTab === 'hub-chat') return log.tipo === 'geral';
        if (currentHubTab === 'hub-master') return log.tipo === 'mestre';
        if (currentHubTab === 'hub-whisper') {
            if (log.tipo !== 'whisper') return false;
            if (globalState.isAdmin) return true;
            return log.remetenteId === watcherId || log.destinatarioId === watcherId;
        }
        return true;
    });

    if (filteredLogs.length === 0) {
        container.innerHTML = '<div class="text-slate-600 italic text-center text-[9px] py-6 px-4">Nenhum registro nesta aba ainda.</div>';
        return;
    }

    let html = '';
    [...filteredLogs].reverse().forEach(log => {
        const timeStr = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '...';

        if (log.tipo === 'dice') {
            html += `
                <div class="bg-slate-900/30 border-l-2 border-amber-500 pl-2 py-1 mb-1 flex items-center flex-wrap gap-1.5">
                    <span class="text-sky-400 font-bold text-[9px]">${log.remetenteNome}</span>
                    <span class="text-slate-400 text-[10px]">rolou <strong class="text-slate-200">${log.dado}</strong> <i class="fas fa-arrow-right text-[8px] text-slate-600 mx-0.5"></i></span>
                    <span class="text-amber-400 font-black text-[12px] drop-shadow-md leading-none">${log.valor}</span>
                    <span class="text-slate-600 text-[8px] ml-auto">${timeStr}</span>
                </div>`;
        }
        else if (log.tipo === 'geral') {
            html += `
                <div class="bg-slate-900/50 border-l-2 border-slate-600 pl-2 py-1 mb-1">
                    <div class="flex justify-between items-baseline mb-0.5">
                        <span class="text-amber-500 font-bold text-[9px]">${log.remetenteNome}</span>
                        <span class="text-slate-500 text-[8px]">${timeStr}</span>
                    </div>
                    <div class="text-slate-200 text-[10px] break-words leading-tight">${log.mensagem}</div>
                </div>`;
        }
        else if (log.tipo === 'mestre') {
            html += `
                <div class="bg-red-900/20 border border-red-900/50 rounded p-2 mb-1 shadow-inner">
                    <div class="text-red-500 font-bold text-[9px] uppercase tracking-widest mb-1 flex justify-between">
                        <span><i class="fas fa-crown"></i> ${log.remetenteNome}</span>
                        <span class="text-[8px] opacity-60">${timeStr}</span>
                    </div>
                    <div class="text-red-200 text-[10px] break-words italic leading-relaxed">${log.mensagem}</div>
                </div>`;
        }
        else if (log.tipo === 'whisper') {
            const isMe = log.remetenteId === watcherId;
            html += `
                <div class="bg-purple-900/20 border-l-2 border-purple-500 pl-2 py-1 mb-1">
                    <div class="flex justify-between items-baseline mb-0.5">
                        <span class="text-purple-400 font-bold text-[9px]">${isMe ? 'Para: ' + log.destinatarioNome : 'De: ' + log.remetenteNome}</span>
                        <span class="text-slate-500 text-[8px]">${timeStr}</span>
                    </div>
                    <div class="text-purple-200 text-[10px] break-words italic leading-tight">"${log.mensagem}"</div>
                </div>`;
        }
    });

    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
}

// Binds de Eventos de Tela do Hub
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.hub-tab-btn').forEach(btn => btn.addEventListener('click', (e) => window.switchHubTab(e.currentTarget.dataset.target)));
    const btnSend = document.getElementById('hub-btn-send'); const inputChat = document.getElementById('hub-chat-input');
    if (btnSend) btnSend.addEventListener('click', () => window.sendHubMessage(currentHubTab === 'hub-master' ? 'mestre' : 'geral'));
    if (inputChat) inputChat.addEventListener('keypress', (e) => { if (e.key === 'Enter') window.sendHubMessage(currentHubTab === 'hub-master' ? 'mestre' : 'geral'); });
    const btnSendW = document.getElementById('hub-btn-whisper-send'); const inputW = document.getElementById('hub-whisper-input');
    if (btnSendW) btnSendW.addEventListener('click', () => window.sendHubMessage('whisper'));
    if (inputW) inputW.addEventListener('keypress', (e) => { if (e.key === 'Enter') window.sendHubMessage('whisper'); });
});
// ==========================================

// --- GESTÃO DE SESSÕES ---
async function updateCharacterSessions(charId) {
    const sessionSelect = document.getElementById('session-select');
    const container = document.getElementById('session-selector-container');

    if (unsubscribeSessions) {
        unsubscribeSessions();
        unsubscribeSessions = null;
    }

    if (!charId) {
        if (container) container.classList.add('hidden');
        return;
    }

    const lastSavedSession = localStorage.getItem(`sessaoAtiva_${charId}`) || "world";
    globalState.activeSessionId = lastSavedSession;

    const q = query(collection(db, "rpg_sessions"), where("playerIds", "array-contains", charId));

    unsubscribeSessions = onSnapshot(q, (snap) => {
        globalState.userSessions = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        if (globalState.userSessions.length > 0) {
            if (container) container.classList.remove('hidden');
            if (sessionSelect) {
                sessionSelect.innerHTML = '<option value="world">🌍 Horário Mundial</option>';
                globalState.userSessions.forEach(sess => { sessionSelect.add(new Option(`👥 ${sess.name}`, sess.id)); });
                sessionSelect.value = globalState.activeSessionId;

                if (globalState.activeSessionId !== "world" && !globalState.userSessions.find(s => s.id === globalState.activeSessionId)) {
                    sessionSelect.value = "world";
                    globalState.activeSessionId = "world";
                    localStorage.setItem(`sessaoAtiva_${charId}`, "world");
                } else if (globalState.activeSessionId !== "world") {
                    // NOVO: Se ele já tem uma sessão ativa válida, auto-carrega o chat RTDB e sussurros!
                    if (window.listenToSessionChat) window.listenToSessionChat(globalState.activeSessionId);
                    if (typeof popularSussurros === 'function') popularSussurros();
                }
            }
        } else {
            if (container) container.classList.add('hidden');
            globalState.activeSessionId = "world";
        }
        renderHeaderWidget();
    });
}

document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'session-select') {
        globalState.activeSessionId = e.target.value;
        if (globalState.selectedCharacterId) localStorage.setItem(`sessaoAtiva_${globalState.selectedCharacterId}`, e.target.value);
        renderHeaderWidget();
        const arenaTab = document.getElementById('arena-combate-content');
        if (arenaTab && !arenaTab.classList.contains('hidden') && window.arena?.init) window.arena.init();

        // NOVO: Reinicia o listener do chat e popula a lista de sussurros
        if (window.listenToSessionChat) window.listenToSessionChat(e.target.value);
        popularSussurros();
    }
});

function popularSussurros() {
    const sel = document.getElementById('hub-whisper-target');
    if (!sel) return;
    sel.innerHTML = '<option value="">Selecione o alvo...</option>';

    if (!globalState.activeSessionId || globalState.activeSessionId === 'world') return;

    const sess = globalState.userSessions?.find(s => s.id === globalState.activeSessionId);
    if (sess && sess.playerIds) {
        sess.playerIds.forEach(pId => {
            if (pId === globalState.selectedCharacterId) return; // Não pode sussurrar pra si mesmo
            const char = globalState.cache.all_personagens.get(pId);
            if (char) {
                sel.add(new Option(char.nome, pId));
            }
        });
    }
}

// --- HEADER DO MUNDO ---
window.getSessionTimeAndPeriod = function () {
    let w = globalState.world.data || { time: "12:00" };
    if (globalState.activeSessionId && globalState.activeSessionId !== 'world') {
        const sess = globalState.userSessions.find(s => s.id === globalState.activeSessionId);
        if (sess && sess.customTime) w = { time: sess.customTime };
    }
    const time = w.time || "12:00";
    const h = parseInt(time.split(':')[0]);
    let period = "Madrugada";
    if (h >= 6 && h < 12) period = "Manhã";
    else if (h >= 12 && h < 18) period = "Tarde";
    else if (h >= 18) period = "Noite";
    return { time, period };
}

function initWorldHeader() {
    onSnapshot(doc(db, 'rpg_world_state', 'main'), (snap) => {
        if (snap.exists()) { globalState.world.data = snap.data(); renderHeaderWidget(); }
    });
    onSnapshot(query(collection(db, 'rpg_locations'), orderBy('name')), (snap) => {
        globalState.world.locations = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (!globalState.world.selectedLocId && globalState.world.locations.length > 0) globalState.world.selectedLocId = globalState.world.locations[0].id;
        renderHeaderWidget();
    });
    onSnapshot(collection(db, 'rpg_events'), (snap) => {
        globalState.world.events = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderHeaderWidget();
    });
    onSnapshot(collection(db, 'rpg_seasons'), (snap) => {
        globalState.world.seasons = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        renderHeaderWidget();
    });
}

function renderHeaderWidget() {
    const container = document.getElementById('header-world-widget');
    if (!container || !globalState.world.data) return;

    const w = globalState.world.data;
    let timeDisplay = w.time || "12:00";
    let dayDisplay = w.day || "1";
    let monthDisplay = w.month || "1";
    let yearDisplay = w.year || "1000";
    let isCustomSession = false;

    if (globalState.activeSessionId && globalState.activeSessionId !== "world") {
        const session = globalState.userSessions?.find(s => s.id === globalState.activeSessionId);
        if (session) {
            timeDisplay = session.customTime || timeDisplay;
            dayDisplay = session.customDay || dayDisplay;
            isCustomSession = true;
        }
    }

    const MOON_PHASES = [
        { name: "Lua Nova", icon: "fa-circle", color: "#334155" },
        { name: "Lua Crescente", icon: "fa-moon", color: "#94a3b8" },
        { name: "Quarto Crescente", icon: "fa-moon", color: "#cbd5e1" },
        { name: "Lua Gibosa", icon: "fa-circle", color: "#e2e8f0" },
        { name: "Lua Cheia", icon: "fa-circle", color: "#ffffff" },
        { name: "Lua Disseminadora", icon: "fa-circle", color: "#e2e8f0" },
        { name: "Quarto Minguante", icon: "fa-moon", color: "#cbd5e1" },
        { name: "Lua Minguante", icon: "fa-moon", color: "#94a3b8" },
        { name: "Eclipse", icon: "fa-circle", color: "#ef4444" },
        { name: "Convergência", icon: "fa-star", color: "#a855f7" }
    ];
    const totalDays = (Number(yearDisplay) * 360) + (Number(monthDisplay) * 30) + Number(dayDisplay);
    let moon = MOON_PHASES[Math.floor((totalDays % 28) / 3.5)] || MOON_PHASES[0];
    const seasonName = globalState.world.seasons?.find(s => s.id === w.seasonId)?.name || "---";

    container.innerHTML = `
        <div class="flex items-center gap-4 animate-fade-in">
            <div class="text-right">
                <div class="text-xl font-mono font-bold ${isCustomSession ? 'text-indigo-400' : 'text-white'} leading-none">${timeDisplay}</div>
                <div class="text-[9px] ${isCustomSession ? 'text-indigo-500' : 'text-amber-500'} font-bold uppercase tracking-widest mt-1">
                    ${isCustomSession ? '<i class="fas fa-users"></i> SESSÃO' : 'MUNDIAL'} • ${dayDisplay}/${monthDisplay}/${yearDisplay}
                </div>
            </div>
            <div class="h-8 w-[1px] bg-slate-700"></div>
            <div class="text-center w-16">
                <div class="text-lg" title="${moon.name}"><i class="fas ${moon.icon}" style="color: ${moon.color}"></i></div>
                <div class="text-[8px] text-slate-400 uppercase font-bold mt-1">${seasonName}</div>
            </div>
        </div>
    `;
    container.classList.remove('hidden');
}

function renderPaginaEmConstrucao(target) {
    if (!target) return;
    target.innerHTML = `
        <div class="flex flex-col h-full w-full items-center justify-center text-center opacity-50 select-none">
            <i class="fas fa-tools text-[8rem] mb-6 text-slate-700 animate-pulse"></i>
            <h2 class="font-cinzel text-4xl tracking-widest uppercase text-slate-400">Em Breve</h2>
            <p class="mt-4 text-xl uppercase tracking-widest text-slate-600">Esta área do império ainda está sendo forjada.</p>
        </div>
    `;
}