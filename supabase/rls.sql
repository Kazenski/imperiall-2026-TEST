-- ============================================================================
-- RLS — Imperiall World (tradução das regras do Firebase para o Supabase)
-- Funções auxiliares usadas por todas as políticas. Fonte legada em
-- supabase/firebase-rules-legacy/*.rules. Aplicado pela migration
-- 20261202200000_base_imperiall.sql; mantido aqui como documentação viva.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Identidade: contas vinculadas a um usuário antigo carregam o UID do Firebase
-- em app_metadata.firebase_uid (gravado pela RPC vincular_conta_legada);
-- contas novas usam auth.uid(). Todas as tabelas referenciam esse "app uid".
-- ---------------------------------------------------------------------------
create or replace function public.app_uid() returns text
language sql stable as $$
  select coalesce(nullif(auth.jwt() -> 'app_metadata' ->> 'firebase_uid', ''), auth.uid()::text)
$$;

create or replace function public.app_email() returns text
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.is_authenticated() returns boolean
language sql stable as $$
  select auth.uid() is not null
$$;

-- Perfil do usuário logado (rpg_users.data). SECURITY DEFINER para não depender
-- da política de rpg_users (evita recursão).
create or replace function public.app_user() returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.rpg_users where id = public.app_uid()
$$;

create or replace function public.app_role() returns text
language sql stable as $$
  select coalesce(public.app_user() ->> 'role', 'jogador')
$$;

-- isAdmin(): e-mail supremo OU cargo 'admin' em rpg_users
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select public.is_authenticated() and (
    public.app_email() in ('kazenski.developer@gmail.com')
    or public.app_role() = 'admin'
  )
$$;

-- isMestre(): admin OU cargo 'mestre'
create or replace function public.is_mestre() returns boolean
language sql stable as $$
  select public.is_admin() or public.app_role() = 'mestre'
$$;

-- jsonb array contém o uid logado?
create or replace function public.jarr_has_me(arr jsonb) returns boolean
language sql stable as $$
  select coalesce(jsonb_typeof(arr) = 'array' and arr ? public.app_uid(), false)
$$;

grant execute on function public.app_uid, public.app_email, public.is_authenticated, public.app_user,
  public.app_role, public.is_admin, public.is_mestre, public.jarr_has_me
  to anon, authenticated;
