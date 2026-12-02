import { supabase } from './supabase.js';

const BUCKET = 'site';

export class StorageReference {
  constructor(path) { this.fullPath = path; this.name = path.split('/').pop(); }
}

// Chave válida no Supabase Storage (mesma regra do tools/migration/storage_common.py):
// mantém o caminho se já é válido; senão tira acentos e troca o resto por "_".
const CHAVE_VALIDA = /^[\w/!\-.*'() &$@=;:+,?]*$/;
export function chaveStorage(path) {
  if (CHAVE_VALIDA.test(path)) return path;
  return Array.from(path).map(ch => {
    const a = ch.normalize('NFKD').replace(/[^\x00-\x7F]/g, '');
    if (!a) return '_';
    return Array.from(a).map(c => (CHAVE_VALIDA.test(c) ? c : '_')).join('');
  }).join('');
}

// O jogo chama `ref(storage, URL_COMPLETA)` para apagar a imagem antiga:
// aceita URL pública do Supabase ou URL antiga do Firebase e extrai a chave.
function caminhoDaUrl(url) {
  const m1 = url.match(/\/storage\/v1\/object\/(?:public|sign)\/[^/]+\/([^?#]+)/);
  if (m1) return decodeURIComponent(m1[1]);
  const m2 = url.match(/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o\/([^?#]+)/);
  if (m2) return chaveStorage(decodeURIComponent(m2[1]));
  return url;
}

export function ref(storage, path = '') {
  const p = String(path);
  return new StorageReference(/^https?:\/\//i.test(p) ? caminhoDaUrl(p) : p);
}
export function getStorage(app) { return { bucket: BUCKET }; }

const EXT_TO_CONTENT_TYPE = {
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogv': 'video/ogg', '.mov': 'video/quicktime', '.m4v': 'video/mp4',
  '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain;charset=utf-8', '.zip': 'application/zip',
  '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

function contentTypeFor(file, fallback) {
  if (file?.type && file.type !== 'application/octet-stream') return file.type;
  const ext = String(file?.name || '').toLowerCase().match(/\.[^/.]+$/)?.[0] || '';
  return EXT_TO_CONTENT_TYPE[ext] || fallback || 'application/octet-stream';
}

export async function uploadBytes(storageRef, data, metadata) {
  const ct = contentTypeFor(data, metadata?.contentType);
  const { error } = await supabase.storage.from(BUCKET).upload(storageRef.fullPath, data, {
    contentType: ct,
    upsert: true
  });
  if (error) throw error;
  return { ref: storageRef };
}

export function uploadBytesResumable(storageRef, data) {
  // Minimal: perform upload and return a task-like object with on('state_changed', ...)
  let resolveFn, rejectFn;
  const promise = new Promise((res, rej) => { resolveFn = res; rejectFn = rej; });
  const task = {
    snapshot: { ref: storageRef, totalBytes: data?.size || 0, bytesTransferred: 0 },
    on(event, progressCb, errorCb, completeCb) {
      (async () => {
        try {
          const { error } = await supabase.storage.from(BUCKET).upload(storageRef.fullPath, data, { upsert: true });
          if (error) throw error;
          const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(storageRef.fullPath);
          task.snapshot.bytesTransferred = task.snapshot.totalBytes;
          if (progressCb) progressCb(task.snapshot);
          if (completeCb) completeCb();
          resolveFn();
        } catch (e) {
          if (errorCb) errorCb(e);
          rejectFn(e);
        }
      })();
      return () => {};
    },
    then: promise.then.bind(promise),
    catch: promise.catch.bind(promise)
  };
  return task;
}

export async function getDownloadURL(storageRef) {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storageRef.fullPath);
  return data.publicUrl;
}

export async function deleteObject(storageRef) {
  const { error } = await supabase.storage.from(BUCKET).remove([storageRef.fullPath]);
  if (error) throw error;
}