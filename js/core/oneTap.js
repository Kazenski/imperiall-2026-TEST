// ARQUIVO: js/core/oneTap.js
// Google One Tap: quem já está logado no Google entra no site automaticamente (ou com um
// toque), sem passar pela tela de redirecionamento. Usa supabase.auth.signInWithIdToken.
//
// Pré-requisitos (uma vez, pelo admin):
//   1. Variável GOOGLE_CLIENT_ID no Vercel (Production e Preview) = o Client ID OAuth
//      configurado no provedor Google do Supabase (Authentication → Providers → Google).
//   2. No Google Cloud Console, esse Client ID precisa ter em "Authorized JavaScript origins":
//      https://imperiallworld.com e https://staging.imperiallworld.com.
//   Sem a variável, o módulo não faz nada (o botão "Entrar com Google" continua funcionando).
//
// A sessão do Supabase já é persistida (localStorage) — quem entrou uma vez continua logado
// ao reabrir o site. O One Tap cobre o caso de sessão expirada/limpa ou primeiro acesso.
import { supabase } from './supabase.js';

let iniciado = false;

function clientId() {
    try { return (window.__SUPABASE_CONFIG__?.GOOGLE_CLIENT_ID || '').trim(); } catch { return ''; }
}

function carregarGIS() {
    return new Promise((resolve) => {
        if (window.google?.accounts?.id) return resolve(true);
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true; s.defer = true;
        s.onload = () => resolve(!!window.google?.accounts?.id);
        s.onerror = () => resolve(false);
        document.head.appendChild(s);
    });
}

// Nonce: o Supabase exige o hash SHA-256 no Google e o valor cru no signInWithIdToken.
async function gerarNonce() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const nonce = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
    const hashHex = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    return { nonce, hashHex };
}

/** Mostra o One Tap se não houver sessão. `aoEntrar` é chamado após o login (opcional). */
export async function iniciarOneTap({ aoEntrar, aoFalhar } = {}) {
    if (iniciado) return;
    const id = clientId();
    if (!id) return; // não configurado
    iniciado = true;

    const { data } = await supabase.auth.getSession();
    if (data?.session) return; // já logado: a sessão persistida resolve

    if (!(await carregarGIS())) { console.warn('[OneTap] GIS não carregou.'); return; }

    const { nonce, hashHex } = await gerarNonce();
    try {
        window.google.accounts.id.initialize({
            client_id: id,
            nonce: hashHex,
            auto_select: true,          // entra sozinho se há uma única conta Google já autorizada
            cancel_on_tap_outside: false,
            itp_support: true,
            use_fedcm_for_prompt: true,
            callback: async (resp) => {
                try {
                    const btn = document.getElementById('btn-login-google');
                    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Entrando…'; }
                    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: resp.credential, nonce });
                    if (error) throw error;
                    aoEntrar?.();
                } catch (e) {
                    console.error('[OneTap] falha ao entrar:', e);
                    const btn = document.getElementById('btn-login-google');
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fab fa-google mr-2"></i> Entrar com Google'; }
                    aoFalhar?.(e);
                }
            }
        });
        window.google.accounts.id.prompt();
    } catch (e) {
        console.warn('[OneTap] indisponível:', e);
    }
}
