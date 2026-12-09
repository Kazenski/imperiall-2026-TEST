import { supabase } from './supabase.js';

export class GoogleAuthProvider {
  constructor() { this.providerId = 'google.com'; }
  static credential(idToken, accessToken) { return { idToken, accessToken, providerId: 'google.com' }; }
}

function mapUser(u) {
  if (!u) return null;
  const toFirebaseId = (p) => p === 'google' ? 'google.com' : (p === 'email' ? 'password' : p);
  const identities = Array.isArray(u.identities) ? u.identities : [];
  const providers = identities.length ? identities.map(i => i.provider) : (u.app_metadata?.providers || []);
  const providerData = providers.map(p => {
    const ident = identities.find(i => i.provider === p);
    return {
      providerId: toFirebaseId(p),
      email: ident?.identity_data?.email || u.email || null,
      displayName: ident?.identity_data?.full_name || ident?.identity_data?.name || null,
      photoURL: ident?.identity_data?.avatar_url || ident?.identity_data?.picture || null
    };
  });
  // Contas migradas do Firebase mantêm o UID original (app_metadata.firebase_uid)
  // para preservar todos os vínculos de dados; contas novas usam o id do Supabase.
  return {
    uid: u.app_metadata?.firebase_uid || u.id,
    supabaseId: u.id,
    firebase_uid: u.app_metadata?.firebase_uid || null,
    email: u.email,
    displayName: u.user_metadata?.full_name || u.user_metadata?.name || null,
    photoURL: u.user_metadata?.avatar_url || u.user_metadata?.picture || null,
    emailVerified: !!u.email_confirmed_at,
    providerData,
    getIdToken: async () => (await supabase.auth.getSession()).data.session?.access_token
  };
}

export function getAuth(app) { return supabase.auth; }

// Semântica do Firebase: o callback dispara uma vez com o estado atual e depois
// só quando o usuário muda (login/logout/troca de conta). O Supabase emite
// INITIAL_SESSION, SIGNED_IN, TOKEN_REFRESHED, USER_UPDATED... para a mesma
// sessão; sem este filtro, cada evento refazia todo o boot do main.js.
export function onAuthStateChanged(authObj, cb) {
  let emitiu = false;
  let ultimoUid = undefined;
  const handle = (u, evento) => {
    const mapped = mapUser(u);
    authObj.currentUser = mapped;           // sempre atualizado (token, identities)
    const uid = mapped ? mapped.uid : null;
    const mudou = !emitiu || uid !== ultimoUid || evento === 'USER_UPDATED';
    if (!mudou) return;
    emitiu = true;
    ultimoUid = uid;
    cb(mapped);
  };
  supabase.auth.getSession().then(({ data }) => {
    handle(data.session?.user || null, 'INITIAL');
  });
  const { data: sub } = supabase.auth.onAuthStateChange((evento, session) => {
    if (evento === 'TOKEN_REFRESHED') { authObj.currentUser = mapUser(session?.user || null); return; }
    handle(session?.user || null, evento);
  });
  return () => { try { sub.subscription.unsubscribe(); } catch (e) {} };
}

export async function signOut(authObj) {
  await supabase.auth.signOut();
}

export async function signInWithEmailAndPassword(authObj, email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  authObj.currentUser = mapUser(data.user);
  return { user: authObj.currentUser };
}

export async function createUserWithEmailAndPassword(authObj, email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  authObj.currentUser = mapUser(data.user);
  return { user: authObj.currentUser };
}

export async function signInWithPopup(authObj, provider) {
  // Use OAuth redirect (Supabase does not support true popup). This will navigate.
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) throw error;
  // Return a placeholder; page will reload after redirect.
  return { user: null };
}

// Login com Google (único método de entrada do Imperiall). Redireciona para o Google
// e volta para a RAIZ do site (a única URL que precisa estar na lista de redirecionamento
// do Supabase); a rota que o usuário queria (ex.: /ficha/mochila) fica guardada em
// sessionStorage e js/main.js navega até ela depois do login. `queryParams` pede
// seleção de conta a cada login.
export async function signInWithGoogle(authObj) {
  try {
    const destino = window.location.pathname + window.location.search;
    if (destino && destino !== '/') sessionStorage.setItem('kz-rota-pos-login', destino);
  } catch (e) { /* sem sessionStorage */ }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + '/',
      queryParams: { prompt: 'select_account' }
    }
  });
  if (error) throw error;
  return { user: null };
}

// Vincula a identidade Google à conta JÁ logada (mesmo id / mesmo firebase_uid).
// Diferente de signInWithPopup, não cria uma conta nova. Redireciona para o Google.
export async function linkWithPopup(authObj, provider) {
  const { error } = await supabase.auth.linkIdentity({
    provider: 'google',
    options: { redirectTo: window.location.href }
  });
  if (error) throw error;
  return { user: authObj.currentUser };
}

export async function signInWithCredential(authObj, credential) {
  // Not fully supported; attempt OAuth with id_token if present
  if (credential?.idToken) {
    const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential.idToken });
    if (error) throw error;
    return { user: mapUser(data.user) };
  }
  throw new Error('signInWithCredential not supported');
}

export async function sendPasswordResetEmail(authObj, email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

export class EmailAuthProvider {
  static credential(email, password) { return { email, password, providerId: 'password' }; }
}

export async function fetchSignInMethodsForEmail(authObj, email) {
  return ['password', 'google.com'];
}

export async function getRedirectResult(authObj) {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return { user: mapUser(data.session.user) };
  return null;
}

export async function linkWithRedirect(authObj, provider) {
  return linkWithPopup(authObj, provider);
}

export async function reauthenticateWithCredential(authObj, user, credential) {
  if (credential?.email && credential?.password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: credential.email, password: credential.password });
    if (error) throw error;
    return { user: mapUser(data.user) };
  }
  return { user };
}

export async function reauthenticateWithPopup(authObj, user, provider) {
  return signInWithPopup(authObj, provider);
}