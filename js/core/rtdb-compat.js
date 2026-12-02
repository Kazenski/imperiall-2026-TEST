// Emula o Realtime Database do Firebase para o chat das sessões
// (`session_chats/{sessionId}`) sobre a tabela public.rpg_chat_mensagens:
//   id text, parent_id text (= sessionId), data jsonb (a mensagem), created_at.
// push() gera uma chave ordenável no tempo, set() insere, onValue() lê as últimas N
// e assina INSERTs via postgres_changes, off() cancela. serverTimestamp() vira epoch ms
// (o chat ordena por `timestamp` numérico).
import { supabase } from './supabase.js';

const TABELAS = { session_chats: 'rpg_chat_mensagens' };
const SENTINEL_TS = { '.sv': 'timestamp' };
const assinaturas = new Map(); // path -> [{ channel }]

function resolver(path) {
  const segs = String(path).split('/').filter(Boolean);
  const tabela = TABELAS[segs[0]];
  if (!tabela) throw new Error(`[rtdb-compat] caminho sem tabela mapeada: ${path}`);
  return { tabela, parentId: segs[1] || null, chave: segs[2] || null };
}

function chavePush() {
  // 9 chars de tempo (base36) + 8 aleatórios: ordena por criação como o push id do Firebase
  const t = Date.now().toString(36).padStart(9, '0');
  const r = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${t}${r}`;
}

function resolverValor(v) {
  if (v && typeof v === 'object' && v['.sv'] === 'timestamp') return Date.now();
  if (Array.isArray(v)) return v.map(resolverValor);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = resolverValor(v[k]); return o; }
  return v;
}

export function ref(db, path) { return { path: String(path), key: String(path).split('/').filter(Boolean).pop() || null }; }
export function push(refObj) { const key = chavePush(); return { path: `${refObj.path}/${key}`, key }; }
export function serverTimestamp() { return SENTINEL_TS; }
export function limitToLast(n) { return { type: 'limitToLast', n }; }
export function query(refObj, ...constraints) { return { ...refObj, _constraints: constraints }; }

export async function set(refObj, value) {
  const { tabela, parentId, chave } = resolver(refObj.path);
  if (!parentId || !chave) throw new Error('[rtdb-compat] set() exige session_chats/{sessionId}/{chave}');
  const { error } = await supabase.from(tabela).insert({ id: chave, parent_id: parentId, data: resolverValor(value) });
  if (error) throw error;
}

export function onValue(refOrQuery, cb, onError) {
  const { tabela, parentId } = resolver(refOrQuery.path);
  const lim = (refOrQuery._constraints || []).find(c => c.type === 'limitToLast')?.n || 200;
  let linhas = new Map();
  let ativo = true;

  const emitir = () => {
    const val = {};
    linhas.forEach((d, k) => { val[k] = d; });
    cb({ val: () => (linhas.size ? val : null), exists: () => linhas.size > 0 });
  };

  (async () => {
    try {
      const { data, error } = await supabase.from(tabela).select('id, data, created_at')
        .eq('parent_id', parentId).order('created_at', { ascending: false }).limit(lim);
      if (error) throw error;
      if (!ativo) return;
      linhas = new Map((data || []).reverse().map(r => [r.id, r.data]));
      emitir();
    } catch (e) {
      console.warn('[rtdb-compat] leitura do chat:', e);
      if (onError) onError(e);
    }
  })();

  const channel = supabase.channel(`chat-${parentId}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: tabela, filter: `parent_id=eq.${parentId}` }, (payload) => {
      if (!ativo || !payload.new) return;
      linhas.set(payload.new.id, payload.new.data);
      while (linhas.size > lim) linhas.delete(linhas.keys().next().value);
      emitir();
    })
    .subscribe();

  const parar = () => { ativo = false; try { supabase.removeChannel(channel); } catch (e) { /* já removido */ } };
  const lista = assinaturas.get(refOrQuery.path) || [];
  lista.push(parar);
  assinaturas.set(refOrQuery.path, lista);
  return parar;
}

export function off(refOrQuery) {
  const path = refOrQuery?.path;
  if (!path) return;
  (assinaturas.get(path) || []).forEach(parar => parar());
  assinaturas.delete(path);
}
