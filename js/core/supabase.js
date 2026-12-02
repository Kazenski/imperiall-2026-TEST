// Cliente Supabase (substitui app/db/auth/storage/rtdb do Firebase).
// URL e anon key vêm de js/core/config.js (gerado no build do Vercel por
// tools/build_config.js); sem config, usa o projeto imperiall-2027 como padrão.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const getEnv = (key) => {
    try {
        if (typeof window !== 'undefined' && window.__SUPABASE_CONFIG__ && window.__SUPABASE_CONFIG__[key]) {
            const v = window.__SUPABASE_CONFIG__[key];
            if (v) return String(v).trim();
        }
    } catch (e) { /* sem config */ }
    return undefined;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL') || "https://cslvpznnirxekalarqid.supabase.co";
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY') || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzbHZwem5uaXJ4ZWthbGFycWlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjExNTcsImV4cCI6MjExMTc5NzE1N30.D-Zx0_kxK21hxwOZawX2a3k_VrgmyjxvErfkslzrw28";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    realtime: { params: { eventsPerSecond: 10 } }
});

// Shims para os imports antigos continuarem válidos
export const app = supabase;
export const db = supabase;
export const auth = supabase.auth;
export const storage = supabase.storage;
export const rtdb = supabase;
