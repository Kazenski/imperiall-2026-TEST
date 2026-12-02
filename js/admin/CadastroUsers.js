// Painel Admin → Controle de Usuários.
// Contas são criadas pelo próprio jogador ao entrar com Google (main.js cria
// rpg_users/{uid} na 1ª vez). Aqui o admin ajusta o cargo e VINCULA uma conta nova
// a um usuário antigo (do Firebase), para que ele herde o UID antigo e enxergue suas
// fichas. A vinculação é feita pela RPC `vincular_conta_legada` (security definer,
// só admin), que grava app_metadata.firebase_uid no auth.users.
import { db, supabase } from '../core/firebase.js';
import { collection, getDocs, doc, updateDoc, serverTimestamp, query } from '../core/firebase.js';
import { escapeHTML } from '../core/utils.js';

let usersCache = [];
let filtro = '';

function fmtData(v) {
    const d = v?.toDate ? v.toDate() : (v ? new Date(v) : null);
    return d && !isNaN(d) ? d.toLocaleDateString('pt-BR') : '—';
}

export async function renderCadastroUsersTab() {
    const container = document.getElementById('cadastro-users-content');
    if (!container) return;

    container.innerHTML = `
        <div class="w-full h-full fade-in flex flex-col p-6 md:p-10 overflow-y-auto custom-scroll pb-16 bg-slate-950">
            <header class="relative text-center mb-8 border-b border-slate-700 pb-6 w-full">
                <h1 class="text-4xl font-bold font-cinzel text-purple-500 tracking-widest drop-shadow-md">
                    <i class="fas fa-users-cog mr-3"></i> Controle de Usuários
                </h1>
                <p class="text-slate-400 mt-2 text-sm italic">Cargos e vinculação das contas Google às contas antigas</p>
            </header>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div class="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl lg:col-span-1 space-y-4">
                    <h2 class="text-xl font-bold font-cinzel text-amber-400 flex items-center gap-2">
                        <i class="fas fa-link"></i> Vincular conta antiga
                    </h2>
                    <p class="text-xs text-slate-400 leading-relaxed">
                        Quem entra com Google ganha uma <strong class="text-sky-400">conta nova</strong>. Escolha-a abaixo e
                        aponte para o <strong class="text-amber-400">usuário antigo</strong> (Firebase): a conta nova passa a
                        usar o UID antigo e vê as fichas dele. O jogador precisa sair e entrar de novo depois.
                    </p>
                    <label class="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Conta nova (Google)</label>
                    <select id="vinc-nova" class="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none focus:border-purple-500"></select>
                    <label class="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Usuário antigo (Firebase)</label>
                    <select id="vinc-antigo" class="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none focus:border-purple-500"></select>
                    <button onclick="window.userAdminTools.vincular()" id="btn-vincular"
                        class="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold py-3 rounded uppercase tracking-wider text-xs transition-colors shadow-md flex items-center justify-center gap-2">
                        <i class="fas fa-link"></i> Vincular
                    </button>
                    <div id="vinc-log" class="hidden p-3 bg-slate-950 rounded border border-slate-800 text-[10px] font-mono max-h-32 overflow-y-auto custom-scroll text-slate-400 space-y-1"></div>
                </div>

                <div class="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl lg:col-span-2 flex flex-col min-h-[450px]">
                    <div class="flex flex-wrap justify-between items-center gap-3 mb-4">
                        <h2 class="text-xl font-bold font-cinzel text-amber-400 flex items-center gap-2">
                            <i class="fas fa-list"></i> Usuários no Sistema
                        </h2>
                        <div class="flex items-center gap-2">
                            <input id="users-filtro" type="search" placeholder="Filtrar por e-mail, nome ou UID"
                                class="bg-slate-950 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none focus:border-purple-500 w-56">
                            <span id="users-count" class="text-xs font-mono bg-slate-950 border border-slate-800 px-2 py-1 rounded text-slate-400">…</span>
                        </div>
                    </div>
                    <div class="overflow-x-auto border border-slate-800 rounded-lg bg-slate-950 flex-grow max-h-[560px] custom-scroll">
                        <table class="w-full text-left text-xs border-collapse">
                            <thead class="sticky top-0 bg-slate-900 text-purple-400 z-10 border-b border-slate-800 shadow-sm">
                                <tr>
                                    <th class="p-3">Usuário</th>
                                    <th class="p-3">UID</th>
                                    <th class="p-3 text-center">Situação</th>
                                    <th class="p-3 text-center w-36">Cargo</th>
                                </tr>
                            </thead>
                            <tbody id="table-users-body" class="divide-y divide-slate-900 text-slate-300">
                                <tr><td colspan="4" class="text-center p-8 text-slate-500 italic">Buscando registros...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>`;

    document.getElementById('users-filtro')?.addEventListener('input', (e) => { filtro = e.target.value.toLowerCase().trim(); renderTabela(); });
    await loadUsersList();
}

function situacao(u) {
    if (u.authId && u.vinculadoEm) return { txt: 'vinculada', cls: 'bg-emerald-900/40 text-emerald-300 border-emerald-500/30' };
    if (u.authId) return { txt: 'conta nova', cls: 'bg-sky-900/40 text-sky-300 border-sky-500/30' };
    return { txt: 'antiga (sem login)', cls: 'bg-amber-900/40 text-amber-300 border-amber-500/30' };
}

async function loadUsersList() {
    try {
        const snap = await getDocs(query(collection(db, 'rpg_users')));
        usersCache = snap.docs.map(d => ({ uid: d.id, ...d.data() }))
            .sort((a, b) => (a.email || '').localeCompare(b.email || ''));
        renderTabela();
        renderSelects();
    } catch (e) {
        console.error('[Usuários]', e);
        const tbody = document.getElementById('table-users-body');
        if (tbody) tbody.innerHTML = `<tr><td colspan="4" class="text-center p-8 text-red-500">Erro ao listar usuários: ${escapeHTML(e.message || String(e))}</td></tr>`;
    }
}

function renderTabela() {
    const tbody = document.getElementById('table-users-body');
    const countBadge = document.getElementById('users-count');
    if (!tbody) return;
    const lista = usersCache.filter(u => !filtro || [u.email, u.emailLogin, u.nome, u.uid].some(v => String(v || '').toLowerCase().includes(filtro)));
    if (countBadge) countBadge.textContent = `${lista.length} de ${usersCache.length}`;
    if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center p-8 text-slate-500 italic">Nenhum usuário encontrado.</td></tr>';
        return;
    }
    tbody.innerHTML = lista.map(u => {
        const role = u.role || 'jogador';
        const s = situacao(u);
        return `
            <tr class="hover:bg-slate-900/40 transition-colors">
                <td class="p-3">
                    <div class="font-bold text-slate-200">${escapeHTML(u.email || 'Sem e-mail')}</div>
                    <div class="text-[10px] text-slate-500">${escapeHTML(u.nome || '')}${u.emailLogin && u.emailLogin !== u.email ? ` · login: ${escapeHTML(u.emailLogin)}` : ''}${u.vinculadoEm ? ` · vinculada em ${fmtData(u.vinculadoEm)}` : ''}</div>
                </td>
                <td class="p-3 font-mono text-slate-500 text-[10px]">${escapeHTML(u.uid)}</td>
                <td class="p-2 text-center"><span class="px-2 py-0.5 rounded border text-[9px] font-black uppercase tracking-widest ${s.cls}">${s.txt}</span></td>
                <td class="p-2 text-center">
                    <select onchange="window.userAdminTools.updateRole('${escapeHTML(u.uid)}', this.value)"
                        class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs outline-none focus:border-purple-500 font-bold ${role === 'admin' ? 'text-purple-400' : (role === 'mestre' ? 'text-red-400' : 'text-sky-400')}">
                        <option value="jogador" ${role === 'jogador' ? 'selected' : ''}>Jogador</option>
                        <option value="mestre" ${role === 'mestre' ? 'selected' : ''}>Mestre</option>
                        <option value="admin" ${role === 'admin' ? 'selected' : ''}>Admin</option>
                    </select>
                </td>
            </tr>`;
    }).join('');
}

function renderSelects() {
    const selNova = document.getElementById('vinc-nova');
    const selAntigo = document.getElementById('vinc-antigo');
    if (!selNova || !selAntigo) return;
    const novas = usersCache.filter(u => u.authId && !u.vinculadoEm);
    const antigas = usersCache.filter(u => !u.authId);
    selNova.innerHTML = novas.length
        ? '<option value="">— escolha a conta Google —</option>' + novas.map(u => `<option value="${escapeHTML(u.authId)}">${escapeHTML(u.email || u.uid)}${u.nome ? ' · ' + escapeHTML(u.nome) : ''}</option>`).join('')
        : '<option value="">Nenhuma conta nova sem vínculo</option>';
    selAntigo.innerHTML = antigas.length
        ? '<option value="">— escolha o usuário antigo —</option>' + antigas.map(u => `<option value="${escapeHTML(u.uid)}">${escapeHTML(u.email || u.uid)} (${escapeHTML(u.role || 'jogador')})</option>`).join('')
        : '<option value="">Nenhum usuário antigo pendente</option>';
    const btn = document.getElementById('btn-vincular');
    if (btn) btn.disabled = !novas.length || !antigas.length;
}

function log(msg, cls = 'text-slate-400') {
    const area = document.getElementById('vinc-log');
    if (!area) return;
    area.classList.remove('hidden');
    area.innerHTML += `<div class="${cls}">${msg}</div>`;
    area.scrollTop = area.scrollHeight;
}

window.userAdminTools = {
    updateRole: async function (uid, newRole) {
        try {
            await updateDoc(doc(db, 'rpg_users', uid), { role: newRole, atualizadoEm: serverTimestamp() });
            await loadUsersList();
        } catch (err) {
            alert('Erro ao atualizar cargo: ' + err.message);
        }
    },

    vincular: async function () {
        const authId = document.getElementById('vinc-nova')?.value;
        const uidAntigo = document.getElementById('vinc-antigo')?.value;
        if (!authId || !uidAntigo) return alert('Escolha a conta nova e o usuário antigo.');
        const nova = usersCache.find(u => u.authId === authId);
        const antigo = usersCache.find(u => u.uid === uidAntigo);
        if (!confirm(`Vincular a conta Google "${nova?.email || authId}" ao usuário antigo "${antigo?.email || uidAntigo}"?\n\nA conta nova passa a usar o UID antigo (fichas, cargo e histórico dele). O perfil provisório da conta nova é removido.`)) return;

        const btn = document.getElementById('btn-vincular');
        btn.disabled = true;
        log(`> Vinculando ${escapeHTML(nova?.email || authId)} → ${escapeHTML(uidAntigo)}...`, 'text-purple-400 font-bold');
        try {
            const { data, error } = await supabase.rpc('vincular_conta_legada', { p_auth_id: authId, p_uid_antigo: uidAntigo });
            if (error) throw error;
            log(`[SUCESSO] ${escapeHTML(nova?.email || authId)} agora é o usuário ${escapeHTML(data?.uid || uidAntigo)}. Peça para o jogador sair e entrar de novo.`, 'text-emerald-400');
        } catch (e) {
            console.error('[Usuários] vincular:', e);
            log(`[ERRO] ${escapeHTML(e.message || String(e))}`, 'text-red-400');
        } finally {
            btn.disabled = false;
            await loadUsersList();
        }
    }
};
