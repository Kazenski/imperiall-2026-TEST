-- ============================================================================
-- Imperiall World · base do projeto Supabase (imperiall-2027)
-- 1) funções de papel (app_uid, is_admin, is_mestre…)   -> espelho em supabase/rls.sql
-- 2) set_updated_at()                                   -> trigger padrão das tabelas JSONB
-- 3) tabelas que não vêm do Firestore: rpg_chat_mensagens (chat das sessões, antes no
--    Realtime Database) e rpg_tipos (lida pelo código, nunca existiu no Firestore)
-- 4) proteção do cargo em rpg_users (só admin troca `role`)
-- 5) RPC vincular_conta_legada (admin liga conta Google nova ao UID antigo)
-- 6) bucket público `site` + políticas de escrita por pasta
-- Idempotente. As tabelas do Firestore são criadas por 20261202200100_tabelas_firestore.sql.
-- ============================================================================

-- 1) funções de papel --------------------------------------------------------
create or replace function public.app_uid() returns text
language sql stable as $$
  select coalesce(nullif(auth.jwt() -> 'app_metadata' ->> 'firebase_uid', ''), auth.uid()::text)
$$;
create or replace function public.app_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;
create or replace function public.is_authenticated() returns boolean
language sql stable as $$ select auth.uid() is not null $$;

create table if not exists public.rpg_users (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.app_user() returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.rpg_users where id = public.app_uid()
$$;
create or replace function public.app_role() returns text
language sql stable as $$ select coalesce(public.app_user() ->> 'role', 'jogador') $$;
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select public.is_authenticated() and (
    public.app_email() in ('kazenski.developer@gmail.com') or public.app_role() = 'admin'
  )
$$;
create or replace function public.is_mestre() returns boolean
language sql stable as $$ select public.is_admin() or public.app_role() = 'mestre' $$;
create or replace function public.jarr_has_me(arr jsonb) returns boolean
language sql stable as $$
  select coalesce(jsonb_typeof(arr) = 'array' and arr ? public.app_uid(), false)
$$;
grant execute on function public.app_uid, public.app_email, public.is_authenticated, public.app_user,
  public.app_role, public.is_admin, public.is_mestre, public.jarr_has_me to anon, authenticated;

-- 2) updated_at --------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- 3) tabelas próprias ---------------------------------------------------------
-- Chat das sessões (era Realtime Database `session_chats/{sessionId}`):
-- parent_id = id da sessão (rpg_sessions), data = mensagem {tipo, remetenteId, remetenteNome,
-- mensagem|dado|valor, destinatarioId?, timestamp(ms)}. Lido via js/core/rtdb-compat.js.
create table if not exists public.rpg_chat_mensagens (
  id text not null,
  parent_id text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
create index if not exists rpg_chat_mensagens_sessao_idx on public.rpg_chat_mensagens (parent_id, created_at);

-- Tipos de raça: manualRegras/racas.js lê `rpg_tipos`; no Firestore a coleção nunca existiu
-- (leitura vazia). Criada vazia para a consulta não dar 404.
create table if not exists public.rpg_tipos (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4) rpg_users: só admin altera `role`; o próprio usuário cria/edita o resto do perfil
create or replace function public.rpg_users_protege_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- service_role/migrations (sem JWT de usuário) e admins passam direto
  if auth.uid() is null or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.data := jsonb_set(coalesce(new.data, '{}'::jsonb), '{role}', '"jogador"'::jsonb, true);
  elsif coalesce(new.data ->> 'role', 'jogador') is distinct from coalesce(old.data ->> 'role', 'jogador') then
    raise exception 'Apenas administradores alteram o cargo.' using errcode = '42501';
  end if;
  return new;
end; $$;
drop trigger if exists trg_rpg_users_protege_role on public.rpg_users;
create trigger trg_rpg_users_protege_role
before insert or update on public.rpg_users
for each row execute function public.rpg_users_protege_role();

-- 5) vincular conta Google nova -> usuário antigo (UID do Firebase) ---------------
-- Grava app_metadata.firebase_uid no auth.users: a partir do próximo token, app_uid()
-- devolve o UID antigo e o jogador enxerga suas fichas (jogadorUid) e seu cargo.
-- O perfil provisório criado no 1º login (rpg_users/{auth_id}) é fundido no antigo.
create or replace function public.vincular_conta_legada(p_auth_id uuid, p_uid_antigo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  perfil_antigo jsonb;
  perfil_novo jsonb;
  novo_id text := p_auth_id::text;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem vincular contas.' using errcode = '42501';
  end if;
  select data into perfil_antigo from public.rpg_users where id = p_uid_antigo;
  if perfil_antigo is null then raise exception 'Usuário antigo % não encontrado em rpg_users.', p_uid_antigo; end if;
  if perfil_antigo ? 'authId' then raise exception 'Esse usuário antigo já está vinculado a uma conta.'; end if;
  if exists (select 1 from auth.users where raw_app_meta_data ->> 'firebase_uid' = p_uid_antigo and id <> p_auth_id) then
    raise exception 'Esse UID antigo já pertence a outra conta de login.';
  end if;
  if not exists (select 1 from auth.users where id = p_auth_id) then
    raise exception 'Conta de login % não encontrada.', p_auth_id;
  end if;

  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('firebase_uid', p_uid_antigo)
   where id = p_auth_id;

  select data into perfil_novo from public.rpg_users where id = novo_id;
  update public.rpg_users
     set data = data || jsonb_strip_nulls(jsonb_build_object(
           'authId', novo_id,
           'vinculadoEm', jsonb_build_object('__ts', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
           'emailLogin', perfil_novo ->> 'email',
           'nome', coalesce(perfil_antigo ->> 'nome', perfil_novo ->> 'nome'),
           'fotoUrl', coalesce(perfil_antigo ->> 'fotoUrl', perfil_novo ->> 'fotoUrl'),
           'provedor', 'google'))
   where id = p_uid_antigo;
  delete from public.rpg_users where id = novo_id;

  return jsonb_build_object('ok', true, 'uid', p_uid_antigo, 'authId', novo_id);
end; $$;
revoke all on function public.vincular_conta_legada(uuid, text) from public;
grant execute on function public.vincular_conta_legada(uuid, text) to authenticated;

-- 6) Storage: bucket público `site` ----------------------------------------------
insert into storage.buckets (id, name, public) values ('site', 'site', true) on conflict (id) do nothing;

-- Quem pode gravar em cada pasta (leitura é pública). Pastas do Mestre/admin
-- (cadastros) exigem is_mestre(); pastas de jogador (ficha, mapa de arena) só login.
create or replace function public.storage_can_write(obj_name text) returns boolean
language sql stable as $$
  select public.is_authenticated() and (
    public.is_mestre()
    or obj_name like 'imagens_rpg/%'     -- imagens da ficha do personagem (menos espiritos/, abaixo)
    or obj_name like 'mapas_arena/%'     -- mapa da arena da sessão
  ) and not (
    obj_name like 'imagens_rpg/espiritos/%' and not public.is_mestre()
  )
$$;
grant execute on function public.storage_can_write(text) to anon, authenticated;

drop policy if exists "site_read" on storage.objects;
drop policy if exists "site_insert" on storage.objects;
drop policy if exists "site_update" on storage.objects;
drop policy if exists "site_delete" on storage.objects;
create policy "site_read" on storage.objects for select to anon, authenticated using (bucket_id = 'site');
create policy "site_insert" on storage.objects for insert to authenticated with check (bucket_id = 'site' and public.storage_can_write(name));
create policy "site_update" on storage.objects for update to authenticated using (bucket_id = 'site' and public.storage_can_write(name)) with check (bucket_id = 'site' and public.storage_can_write(name));
create policy "site_delete" on storage.objects for delete to authenticated using (bucket_id = 'site' and public.storage_can_write(name));

notify pgrst, 'reload schema';
