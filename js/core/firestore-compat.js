// Firestore-compatible API backed by Supabase Postgres (JSONB per collection)
import { supabase } from './supabase.js';

function tableForSegments(segments) {
  if (segments.length <= 2) return segments[0].toLowerCase();
  // subcollection: parent_child
  return (segments[0] + "_" + segments[segments.length - 1]).toLowerCase();
}

// Em um DocumentReference o último segmento é o id do documento, não o nome da
// coleção: a/{parentId}/b/{docId} -> tabela a_b. Sem isso, doc() em subcoleção
// procurava a tabela "a_<docId>" e dava 404.
function tableForDocSegments(segments) {
  if (segments.length <= 2) return segments[0].toLowerCase();
  return (segments[0] + "_" + segments[segments.length - 2]).toLowerCase();
}

function parentIdForSegments(segments) {
  if (segments.length >= 3) return segments[segments.length - 2];
  return null;
}

// Um DocumentReference termina no id do DOCUMENTO: a/{parentId}/b/{docId}.
// O pai é o antepenúltimo segmento — usar o penúltimo devolvia o nome da
// coleção ("b") e gravava parent_id errado em tabelas de subcoleção.
function parentIdForDocSegments(segments) {
  if (segments.length >= 4) return segments[segments.length - 3];
  return null;
}

function parentColForTable(table) {
  // any subcollection table uses generic parent_id column
  return 'parent_id';
}

export class Timestamp {
  constructor(iso) { this._iso = iso || new Date().toISOString(); }
  toDate() { return new Date(this._iso); }
  toMillis() { return new Date(this._iso).getTime(); }
  // Código antigo lê `.seconds` (ex.: cadastroLojas, manualGeral)
  get seconds() { return Math.floor(this.toMillis() / 1000); }
  get nanoseconds() { return (this.toMillis() % 1000) * 1e6; }
  toISOString() { return this._iso; }
  toJSON() { return this._iso; }
  toString() { return this._iso; }
  static now() { return new Timestamp(new Date().toISOString()); }
  static fromDate(d) { return new Timestamp((d instanceof Date ? d : new Date(d)).toISOString()); }
  static fromMillis(ms) { return new Timestamp(new Date(ms).toISOString()); }
}

export function serverTimestamp() { return { __sentinel: 'serverTimestamp' }; }

export function increment(n = 1) { return { __sentinel: 'increment', value: n }; }
export function deleteField() { return { __sentinel: 'deleteField' }; }
export function arrayUnion(...vals) { return { __sentinel: 'arrayUnion', values: vals }; }
export function arrayRemove(...vals) { return { __sentinel: 'arrayRemove', values: vals }; }

function isSentinel(v) { return v && typeof v === 'object' && v.__sentinel; }

function transformForWrite(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Timestamp) return { __ts: value.toISOString() };
  if (isSentinel(value)) {
    if (value.__sentinel === 'serverTimestamp') return { __ts: new Date().toISOString() };
    return value; // handle in update logic
  }
  if (Array.isArray(value)) return value.map(transformForWrite);
  if (value instanceof Date) return { __ts: value.toISOString() };
  if (typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) out[k] = transformForWrite(value[k]);
    return out;
  }
  return value;
}

function revive(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'object' && value.__ts) return new Timestamp(value.__ts);
  if (Array.isArray(value)) return value.map(revive);
  if (typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) out[k] = revive(value[k]);
    return out;
  }
  return value;
}

function getTable(refOrQuery) { return refOrQuery._table; }

// Reference classes
export class CollectionReference {
  constructor(segments) {
    this._segments = segments;
    this._table = tableForSegments(segments);
    this._parent = parentIdForSegments(segments);
    this.path = segments.join('/');
    this.id = segments[segments.length - 1];
  }
}

export class DocumentReference {
  constructor(segments) {
    this._segments = segments;
    this._table = tableForDocSegments(segments);
    this._parent = parentIdForDocSegments(segments);
    this.id = segments[segments.length - 1];
    this.path = segments.join('/');
  }
}

// Firestore aceita caminhos com barra num único argumento: doc(db, 'a/b').
function splitSegments(segments) {
  return segments.flatMap(s => String(s).split('/')).filter(Boolean);
}

export function collection(dbOrRef, ...segments) {
  // support collection(db, 'users') or collection(docRef, 'sub')
  let segs = splitSegments(segments);
  if (dbOrRef && dbOrRef._segments) {
    segs = [...dbOrRef._segments, ...segs];
  }
  return new CollectionReference(segs);
}

function novoId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now() + Math.random());
}

export function doc(dbOrRef, ...segments) {
  let segs = splitSegments(segments);
  if (dbOrRef && dbOrRef._segments) {
    segs = [...dbOrRef._segments, ...segs];
  }
  // doc(collectionRef) sem id: gera um id novo, como no Firestore (usado para obter
  // um id antes de gravar: `doc(collection(db, 'x')).id`).
  if (segs.length % 2 === 1) segs = [...segs, novoId()];
  return new DocumentReference(segs);
}

// documentId(): sentinela aceita em where(documentId(), 'in', [...]) — compara com o id da linha.
const DOCUMENT_ID = { __sentinel: 'documentId' };
export function documentId() { return DOCUMENT_ID; }

// Query
export class Query {
  constructor(collectionRef, constraints = []) {
    this._collection = collectionRef;
    this._table = collectionRef._table;
    this._parent = collectionRef._parent;
    this._constraints = constraints;
  }
}

export function query(collectionRef, ...constraints) {
  return new Query(collectionRef, [...(collectionRef._constraints || []), ...constraints]);
}

export function where(field, op, value) { return { type: 'where', field, op, value }; }
export function or(...constraints) { return { type: 'or', constraints }; }
export function orderBy(field, dir = 'asc') { return { type: 'orderBy', field, dir }; }
export function limit(n) { return { type: 'limit', n }; }
export function startAfter(...args) { return { type: 'startAfter', args }; }
export function startAt(...args) { return { type: 'startAt', args }; }

function applyWhere(rows, constraints) {
  let out = rows;
  for (const c of constraints.filter(c => c.type === 'where')) {
    out = out.filter(row => {
      const d = row.data || {};
      // resolve dotted field
      const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
      const val = c.field === DOCUMENT_ID ? row.id : get(d, c.field);
      const cmp = c.value;
      switch (c.op) {
        case '==': return val === cmp || (val && cmp && val.toString() === cmp.toString() && !(val instanceof Timestamp));
        case '!=': return !(val === cmp);
        case '<': return val < cmp;
        case '<=': return val <= cmp;
        case '>': return val > cmp;
        case '>=': return val >= cmp;
        case 'in': return Array.isArray(cmp) && cmp.includes(val);
        case 'not-in': return Array.isArray(cmp) && !cmp.includes(val);
        case 'array-contains': return Array.isArray(val) && val.includes(cmp);
        case 'array-contains-any': return Array.isArray(val) && Array.isArray(cmp) && cmp.some(v => val.includes(v));
        default: return true;
      }
    });
  }
  return out;
}

function applyOrderBy(rows, constraints) {
  const obs = constraints.filter(c => c.type === 'orderBy');
  if (obs.length === 0) return rows;
  const sorted = [...rows].sort((a, b) => {
    for (const o of obs) {
      const get = (obj, path) => path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), obj);
      const va = get(a.data || {}, o.field);
      const vb = get(b.data || {}, o.field);
      const aMs = va instanceof Timestamp ? va.toMillis() : (va && va.__ts ? new Date(va.__ts).getTime() : (typeof va === 'string' && /^\d{4}-/.test(va) ? new Date(va).getTime() : va));
      const bMs = vb instanceof Timestamp ? vb.toMillis() : (vb && vb.__ts ? new Date(vb.__ts).getTime() : (typeof vb === 'string' && /^\d{4}-/.test(vb) ? new Date(vb).getTime() : vb));
      const av = (aMs !== undefined && aMs !== null && !isNaN(aMs) && (va instanceof Timestamp || (typeof va==='string'&&/^\d{4}-/.test(va)))) ? aMs : va;
      const bv = (bMs !== undefined && bMs !== null && !isNaN(bMs) && (vb instanceof Timestamp || (typeof vb==='string'&&/^\d{4}-/.test(vb)))) ? bMs : vb;
      if (av === bv) continue;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      const cmp = av > bv ? 1 : -1;
      return o.dir === 'desc' ? -cmp : cmp;
    }
    return 0;
  });
  return sorted;
}

const PAGE_SIZE = 1000; // teto padrão do PostgREST por requisição

async function fetchRows(refOrQuery) {
  const table = refOrQuery._table;
  const parent = refOrQuery._parent;
  const parentCol = parentColForTable(table);
  const constraints = refOrQuery._constraints || [];
  const lim = constraints.find(c => c.type === 'limit');
  // Sem orderBy/where no servidor, um limit só pode ser aplicado no cliente;
  // porém quando não há where/orderBy, podemos parar cedo.
  const canStopEarly = lim && !constraints.some(c => c.type === 'where' || c.type === 'orderBy');

  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    let q = supabase.from(table).select('*').order('id').range(from, from + PAGE_SIZE - 1);
    if (parent && parentCol) q = q.eq(parentCol, parent);
    const { data, error } = await q;
    if (error) throw error;
    for (const r of data || []) rows.push({ id: r.id, parent_id: r.parent_id || null, data: revive(r.data || {}), _row: r });
    if (!data || data.length < PAGE_SIZE) break;
    if (canStopEarly && rows.length >= lim.n) break;
  }
  return rows;
}

// Referência reconstruída a partir da linha (para `docSnap.ref` em batch.update etc.).
function refFromRow(table, row) {
  const ref = Object.create(DocumentReference.prototype);
  ref._segments = [table, row.id];
  ref._table = table;
  ref._parent = row.parent_id || null;
  ref.id = row.id;
  ref.path = `${table}/${row.id}`;
  return ref;
}

function makeDocSnapshot(row, ref) {
  return {
    id: row ? row.id : (ref ? ref.id : null),
    ref,
    exists: () => !!row,
    data: () => row ? row.data : undefined,
    get: (field) => row ? (row.data || {})[field] : undefined
  };
}

function makeQuerySnapshot(rows, table) {
  const docs = rows.map(r => ({
    id: r.id,
    ref: refFromRow(table, r),
    exists: () => true,
    data: () => r.data,
    get: (f) => (r.data || {})[f]
  }));
  return {
    docs,
    size: docs.length,
    empty: docs.length === 0,
    forEach: (cb) => docs.forEach(cb)
  };
}

// Subcoleções têm PK composta (parent_id, id): toda operação por documento
// precisa filtrar pelos dois para não colidir entre pais diferentes.
function byDoc(q, ref) {
  q = q.eq('id', ref.id);
  if (ref._parent) q = q.eq(parentColForTable(ref._table), ref._parent);
  return q;
}

export async function getDoc(ref) {
  const { data, error } = await byDoc(supabase.from(ref._table).select('*'), ref).maybeSingle();
  if (error) throw error;
  return makeDocSnapshot(data ? { id: data.id, data: revive(data.data || {}) } : null, ref);
}

export async function getDocs(refOrQuery) {
  const constraints = refOrQuery._constraints || [];
  let rows = await fetchRows(refOrQuery);
  rows = applyWhere(rows, constraints);
  rows = applyOrderBy(rows, constraints);
  const lim = constraints.find(c => c.type === 'limit');
  if (lim) rows = rows.slice(0, lim.n);
  return makeQuerySnapshot(rows, refOrQuery._table);
}

export async function addDoc(collectionRef, data) {
  const table = collectionRef._table;
  const id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now() + Math.random());
  const parentCol = parentColForTable(table);
  const row = { id, data: transformForWrite(data || {}) };
  if (parentCol && collectionRef._parent) row[parentCol] = collectionRef._parent;
  const { error } = await supabase.from(table).insert(row);
  if (error) throw error;
  return { id };
}

// Merge profundo com a semântica do Firestore para setDoc(..., { merge: true }):
// mapas são mesclados recursivamente; arrays, primitivos e Timestamps ({__ts}) substituem;
// deleteField() remove a chave. Um merge raso aqui apagava disciplinas/trimestres inteiros
// da pauta de notas (incidente de 07/11/2026).
function isPlainMap(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !v.__ts && !isSentinel(v);
}
// Resolve increment/arrayUnion/arrayRemove contra o valor atual (usado por setDoc,
// com ou sem merge; no updateDoc o applyUpdate já trata caminhos pontilhados).
function resolveSentinel(v, atual) {
  switch (v.__sentinel) {
    case 'increment': return (Number(atual) || 0) + v.value;
    case 'arrayUnion': { const arr = Array.isArray(atual) ? [...atual] : []; v.values.forEach(x => { if (!arr.includes(x)) arr.push(x); }); return arr; }
    case 'arrayRemove': return (Array.isArray(atual) ? atual : []).filter(x => !v.values.includes(x));
    default: return v;
  }
}
function deepMerge(base, patch) {
  const out = isPlainMap(base) ? { ...base } : {};
  for (const k of Object.keys(patch || {})) {
    const v = patch[k];
    if (isSentinel(v) && v.__sentinel === 'deleteField') { delete out[k]; continue; }
    if (isSentinel(v)) { out[k] = resolveSentinel(v, out[k]); continue; }
    if (isPlainMap(v) && isPlainMap(out[k])) out[k] = deepMerge(out[k], v);
    else out[k] = v;
  }
  return out;
}
// setDoc sem merge: não há valor anterior, sentinelas partem do zero/vazio.
function resolveFresh(value) {
  if (Array.isArray(value)) return value.map(resolveFresh);
  if (isSentinel(value)) return value.__sentinel === 'deleteField' ? undefined : resolveSentinel(value, undefined);
  if (isPlainMap(value)) { const o = {}; for (const k of Object.keys(value)) { const r = resolveFresh(value[k]); if (r !== undefined) o[k] = r; } return o; }
  return value;
}

export async function setDoc(ref, data, options = {}) {
  const table = ref._table;
  const parentCol = parentColForTable(table);
  const { data: existing } = await byDoc(supabase.from(table).select('*'), ref).maybeSingle();
  let newData;
  const transformed = transformForWrite(data || {});
  if (options && options.merge) {
    newData = deepMerge(existing ? (existing.data || {}) : {}, transformed);
  } else {
    newData = resolveFresh(transformed);
  }
  const row = { id: ref.id, data: newData };
  if (parentCol && ref._parent) row[parentCol] = ref._parent;
  // update se existe, insert se não: respeita políticas RLS distintas para INSERT/UPDATE
  const { error } = existing
    ? await byDoc(supabase.from(table).update(row), ref)
    : await supabase.from(table).insert(row);
  if (error) throw error;
  return;
}

function setNested(target, path, value) {
  const parts = path.split('.');
  let cur = target;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] === undefined || cur[parts[i]] === null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function applyUpdate(target, updates) {
  for (const key of Object.keys(updates)) {
    const val = updates[key];
    if (isSentinel(val)) {
      if (val.__sentinel === 'deleteField') {
        // delete nested
        const parts = key.split('.');
        let cur = target;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!cur[parts[i]]) return;
          cur = cur[parts[i]];
        }
        delete cur[parts[parts.length - 1]];
        continue;
      }
      if (val.__sentinel === 'increment') {
        const parts = key.split('.');
        let cur = target;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!cur[parts[i]]) cur[parts[i]] = {};
          cur = cur[parts[i]];
        }
        const k = parts[parts.length - 1];
        cur[k] = (cur[k] || 0) + val.value;
        continue;
      }
      if (val.__sentinel === 'arrayUnion') {
        const parts = key.split('.');
        let cur = target;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!cur[parts[i]]) cur[parts[i]] = {};
          cur = cur[parts[i]];
        }
        const k = parts[parts.length - 1];
        if (!Array.isArray(cur[k])) cur[k] = [];
        for (const v of val.values) if (!cur[k].includes(v)) cur[k].push(transformForWrite(v));
        continue;
      }
      if (val.__sentinel === 'arrayRemove') {
        const parts = key.split('.');
        let cur = target;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!cur[parts[i]]) cur[parts[i]] = {};
          cur = cur[parts[i]];
        }
        const k = parts[parts.length - 1];
        if (Array.isArray(cur[k])) cur[k] = cur[k].filter(x => !val.values.includes(x));
        continue;
      }
      if (val.__sentinel === 'serverTimestamp') {
        setNested(target, key, { __ts: new Date().toISOString() });
        continue;
      }
    }
    // transform nested sentinels inside objects? transformForWrite handles
    setNested(target, key, transformForWrite(val));
  }
}

export async function updateDoc(ref, updates) {
  const table = ref._table;
  const { data: existing } = await byDoc(supabase.from(table).select('*'), ref).maybeSingle();
  const current = existing ? (existing.data || {}) : {};
  const next = JSON.parse(JSON.stringify(current));
  applyUpdate(next, updates || {});
  const row = { id: ref.id, data: next };
  const parentCol = parentColForTable(table);
  if (parentCol && ref._parent) row[parentCol] = ref._parent;
  // Firestore: updateDoc falha se o documento não existe. Aqui: update se existe,
  // senão insert (compatível com políticas RLS separadas para INSERT/UPDATE).
  const { error } = existing
    ? await byDoc(supabase.from(table).update(row), ref)
    : await supabase.from(table).insert(row);
  if (error) throw error;
}

export async function deleteDoc(ref) {
  const { error } = await byDoc(supabase.from(ref._table).delete(), ref);
  if (error) throw error;
}

// onSnapshot
export function onSnapshot(refOrQuery, onNext, onError) {
  let unsubscribed = false;
  const table = refOrQuery._table;
  const isDoc = refOrQuery instanceof DocumentReference;
  const parent = refOrQuery._parent;
  const constraints = refOrQuery._constraints || [];

  const emit = async () => {
    if (unsubscribed) return;
    try {
      if (isDoc) {
        const snap = await getDoc(refOrQuery);
        onNext(snap);
      } else {
        const snap = await getDocs(refOrQuery);
        onNext(snap);
      }
    } catch (e) {
      if (onError) onError(e);
    }
  };

  emit();

  // realtime subscription
  const channel = supabase.channel('table-' + table + '-' + Math.random())
    .on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
      // filter by parent if needed
      const pid = parent;
      const parentCol = parentColForTable(table);
      if (pid && parentCol) {
        const row = payload.new || payload.old;
        if (row && row[parentCol] !== pid) return;
      }
      emit();
    })
    .subscribe();

  return () => {
    unsubscribed = true;
    try { supabase.removeChannel(channel); } catch (e) {}
  };
}

// Batch
export class WriteBatch {
  constructor() { this.ops = []; }
  set(ref, data, options) { this.ops.push({ type: 'set', ref, data, options }); return this; }
  update(ref, data) { this.ops.push({ type: 'update', ref, data }); return this; }
  delete(ref) { this.ops.push({ type: 'delete', ref }); return this; }
  async commit() {
    for (const op of this.ops) {
      if (op.type === 'set') await setDoc(op.ref, op.data, op.options || {});
      else if (op.type === 'update') await updateDoc(op.ref, op.data);
      else if (op.type === 'delete') await deleteDoc(op.ref);
    }
  }
}
export function writeBatch(db) { return new WriteBatch(); }

// runTransaction — semântica do Firestore: leituras na hora, escritas ENFILEIRADAS e
// aplicadas só depois que a função termina sem lançar erro (o jogo usa
// `transaction.update(...)` sem await e `throw` para abortar). Não há lock no banco:
// é read-modify-write em série, suficiente para o volume de uma mesa de RPG.
export async function runTransaction(db, fn) {
  const ops = [];
  const tx = {
    get(ref) { return getDoc(ref); },
    set(ref, data, options) { ops.push({ type: 'set', ref, data, options }); return tx; },
    update(ref, data) { ops.push({ type: 'update', ref, data }); return tx; },
    delete(ref) { ops.push({ type: 'delete', ref }); return tx; }
  };
  const result = await fn(tx);
  for (const op of ops) {
    if (op.type === 'set') await setDoc(op.ref, op.data, op.options || {});
    else if (op.type === 'update') await updateDoc(op.ref, op.data);
    else await deleteDoc(op.ref);
  }
  return result;
}

// getFirestore / getStorage shims
export function getFirestore(app) { return supabase; }
export function getStorage(app) { return supabase.storage; }
export function getAuth(app) { return supabase.auth; }
export function getDatabase(app) { return supabase; }

// FieldPath not needed

// collectionGroup not implemented

// doc with auto id? Firestore doc(collection) creates ref with auto id; support:
export function _docAuto(collectionRef) {
  return doc(collectionRef, crypto.randomUUID());
}