// Substitui `httpsCallable` do Firebase: cada callable vai para a Supabase Edge
// Function de mesmo nome, em kebab-case. Mantém o contrato das callables:
// `const { data } = await fn(payload)` e erros com `.message` legível.
// (Os CRUDs do antigo Kaz IA saíram daqui em v1.15.2 — o gerador de planos agora é
// o Planejamento, com `gerar-planejamento`.)
import { supabase } from './supabase.js';

export function getFunctions(app) { return { app }; }

// Nome da callable -> slug da Edge Function (pasta em supabase/functions/<slug>)
const EDGE = {
  corrigirAvaliacao: 'corrigir-avaliacao',
  obterResultadoAvaliacao: 'obter-resultado-avaliacao',
  executarSql: 'executar-sql',
  executarPython: 'executar-python'
};
const toSlug = (name) => EDGE[name] || name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

async function invokeEdge(name, payload) {
  const { data, error } = await supabase.functions.invoke(toSlug(name), { body: payload ?? {} });
  if (error) {
    let msg = error.message || 'Erro na função ' + name;
    try {
      const body = await error.context?.json?.();
      if (body?.error) msg = body.error;
    } catch (_) { /* mantém msg */ }
    const err = new Error(msg);
    err.code = error.context?.status === 401 ? 'unauthenticated' : 'internal';
    throw err;
  }
  if (data && data.error) throw new Error(data.error);
  return data;
}

export function httpsCallable(functions, name) {
  return async (payload) => ({ data: await invokeEdge(name, payload) });
}
