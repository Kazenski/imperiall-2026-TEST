-- ============================================================================
-- Imperiall World · schema (documentação viva; o que vale está em supabase/migrations/)
-- Padrão: tabela = coleção do Firestore em minúsculas; documento inteiro em `data` (jsonb).
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- Tabelas próprias (20261202200000_base_imperiall.sql)
-- rpg_users: perfil/cargo (email, nome, fotoUrl, role: jogador|mestre|admin, authId, vinculadoEm)
-- rpg_chat_mensagens: chat das sessões (parent_id = sessão), era o Realtime Database
-- rpg_tipos: tipos de raça (vazia)
create table if not exists public.rpg_chat_mensagens (id text not null, parent_id text not null, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (parent_id, id));
create table if not exists public.rpg_tipos (id text primary key, data jsonb not null default '{}'::jsonb, parent_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

-- Tabelas vindas do Firestore (20261202200100_tabelas_firestore.sql)
-- origem Firestore: historias_mestre
create table if not exists public.historias_mestre (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.historias_mestre enable row level security;
drop trigger if exists trg_historias_mestre_updated on public.historias_mestre;
create trigger trg_historias_mestre_updated before update on public.historias_mestre for each row execute function public.set_updated_at();

-- origem Firestore: musicas_rpg
create table if not exists public.musicas_rpg (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.musicas_rpg enable row level security;
drop trigger if exists trg_musicas_rpg_updated on public.musicas_rpg;
create trigger trg_musicas_rpg_updated before update on public.musicas_rpg for each row execute function public.set_updated_at();

-- origem Firestore: rpg_aliados_templates
create table if not exists public.rpg_aliados_templates (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_aliados_templates enable row level security;
drop trigger if exists trg_rpg_aliados_templates_updated on public.rpg_aliados_templates;
create trigger trg_rpg_aliados_templates_updated before update on public.rpg_aliados_templates for each row execute function public.set_updated_at();

-- origem Firestore: rpg_aliados_templates_backup
create table if not exists public.rpg_aliados_templates_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_aliados_templates_backup enable row level security;
drop trigger if exists trg_rpg_aliados_templates_backup_updated on public.rpg_aliados_templates_backup;
create trigger trg_rpg_aliados_templates_backup_updated before update on public.rpg_aliados_templates_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_armasEspirituais
create table if not exists public.rpg_armasespirituais (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_armasespirituais enable row level security;
drop trigger if exists trg_rpg_armasespirituais_updated on public.rpg_armasespirituais;
create trigger trg_rpg_armasespirituais_updated before update on public.rpg_armasespirituais for each row execute function public.set_updated_at();

-- origem Firestore: rpg_armasEspirituais_backup
create table if not exists public.rpg_armasespirituais_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_armasespirituais_backup enable row level security;
drop trigger if exists trg_rpg_armasespirituais_backup_updated on public.rpg_armasespirituais_backup;
create trigger trg_rpg_armasespirituais_backup_updated before update on public.rpg_armasespirituais_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_armazenamentos
create table if not exists public.rpg_armazenamentos (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_armazenamentos enable row level security;
drop trigger if exists trg_rpg_armazenamentos_updated on public.rpg_armazenamentos;
create trigger trg_rpg_armazenamentos_updated before update on public.rpg_armazenamentos for each row execute function public.set_updated_at();

-- origem Firestore: rpg_assentamentos
create table if not exists public.rpg_assentamentos (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_assentamentos enable row level security;
drop trigger if exists trg_rpg_assentamentos_updated on public.rpg_assentamentos;
create trigger trg_rpg_assentamentos_updated before update on public.rpg_assentamentos for each row execute function public.set_updated_at();

-- origem Firestore: rpg_assentamentos_backup
create table if not exists public.rpg_assentamentos_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_assentamentos_backup enable row level security;
drop trigger if exists trg_rpg_assentamentos_backup_updated on public.rpg_assentamentos_backup;
create trigger trg_rpg_assentamentos_backup_updated before update on public.rpg_assentamentos_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_assentamentos/{id}/estabelecimentos
create table if not exists public.rpg_assentamentos_estabelecimentos (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
alter table public.rpg_assentamentos_estabelecimentos enable row level security;
drop trigger if exists trg_rpg_assentamentos_estabelecimentos_updated on public.rpg_assentamentos_estabelecimentos;
create trigger trg_rpg_assentamentos_estabelecimentos_updated before update on public.rpg_assentamentos_estabelecimentos for each row execute function public.set_updated_at();

-- origem Firestore: rpg_assentamentos/{id}/missoes
create table if not exists public.rpg_assentamentos_missoes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
alter table public.rpg_assentamentos_missoes enable row level security;
drop trigger if exists trg_rpg_assentamentos_missoes_updated on public.rpg_assentamentos_missoes;
create trigger trg_rpg_assentamentos_missoes_updated before update on public.rpg_assentamentos_missoes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_atributos
create table if not exists public.rpg_atributos (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_atributos enable row level security;
drop trigger if exists trg_rpg_atributos_updated on public.rpg_atributos;
create trigger trg_rpg_atributos_updated before update on public.rpg_atributos for each row execute function public.set_updated_at();

-- origem Firestore: rpg_atualizacoes_sistema
create table if not exists public.rpg_atualizacoes_sistema (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_atualizacoes_sistema enable row level security;
drop trigger if exists trg_rpg_atualizacoes_sistema_updated on public.rpg_atualizacoes_sistema;
create trigger trg_rpg_atualizacoes_sistema_updated before update on public.rpg_atualizacoes_sistema for each row execute function public.set_updated_at();

-- origem Firestore: rpg_atualizacoes_sistema_backup
create table if not exists public.rpg_atualizacoes_sistema_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_atualizacoes_sistema_backup enable row level security;
drop trigger if exists trg_rpg_atualizacoes_sistema_backup_updated on public.rpg_atualizacoes_sistema_backup;
create trigger trg_rpg_atualizacoes_sistema_backup_updated before update on public.rpg_atualizacoes_sistema_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_balanceamento_itens_precos_geral
create table if not exists public.rpg_balanceamento_itens_precos_geral (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_balanceamento_itens_precos_geral enable row level security;
drop trigger if exists trg_rpg_balanceamento_itens_precos_geral_updated on public.rpg_balanceamento_itens_precos_geral;
create trigger trg_rpg_balanceamento_itens_precos_geral_updated before update on public.rpg_balanceamento_itens_precos_geral for each row execute function public.set_updated_at();

-- origem Firestore: rpg_classes
create table if not exists public.rpg_classes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_classes enable row level security;
drop trigger if exists trg_rpg_classes_updated on public.rpg_classes;
create trigger trg_rpg_classes_updated before update on public.rpg_classes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_classes_backup
create table if not exists public.rpg_classes_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_classes_backup enable row level security;
drop trigger if exists trg_rpg_classes_backup_updated on public.rpg_classes_backup;
create trigger trg_rpg_classes_backup_updated before update on public.rpg_classes_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_combate_ativo
create table if not exists public.rpg_combate_ativo (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_combate_ativo enable row level security;
drop trigger if exists trg_rpg_combate_ativo_updated on public.rpg_combate_ativo;
create trigger trg_rpg_combate_ativo_updated before update on public.rpg_combate_ativo for each row execute function public.set_updated_at();

-- origem Firestore: rpg_combates
create table if not exists public.rpg_combates (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_combates enable row level security;
drop trigger if exists trg_rpg_combates_updated on public.rpg_combates;
create trigger trg_rpg_combates_updated before update on public.rpg_combates for each row execute function public.set_updated_at();

-- origem Firestore: rpg_combates/{id}/logCombate
create table if not exists public.rpg_combates_logcombate (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
alter table public.rpg_combates_logcombate enable row level security;
drop trigger if exists trg_rpg_combates_logcombate_updated on public.rpg_combates_logcombate;
create trigger trg_rpg_combates_logcombate_updated before update on public.rpg_combates_logcombate for each row execute function public.set_updated_at();

-- origem Firestore: rpg_combates/{id}/participantes
create table if not exists public.rpg_combates_participantes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
alter table public.rpg_combates_participantes enable row level security;
drop trigger if exists trg_rpg_combates_participantes_updated on public.rpg_combates_participantes;
create trigger trg_rpg_combates_participantes_updated before update on public.rpg_combates_participantes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_configuracao_randomizacao_lojas
create table if not exists public.rpg_configuracao_randomizacao_lojas (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_configuracao_randomizacao_lojas enable row level security;
drop trigger if exists trg_rpg_configuracao_randomizacao_lojas_updated on public.rpg_configuracao_randomizacao_lojas;
create trigger trg_rpg_configuracao_randomizacao_lojas_updated before update on public.rpg_configuracao_randomizacao_lojas for each row execute function public.set_updated_at();

-- origem Firestore: rpg_configuracoes
create table if not exists public.rpg_configuracoes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_configuracoes enable row level security;
drop trigger if exists trg_rpg_configuracoes_updated on public.rpg_configuracoes;
create trigger trg_rpg_configuracoes_updated before update on public.rpg_configuracoes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_constelacoes_backup
create table if not exists public.rpg_constelacoes_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_constelacoes_backup enable row level security;
drop trigger if exists trg_rpg_constelacoes_backup_updated on public.rpg_constelacoes_backup;
create trigger trg_rpg_constelacoes_backup_updated before update on public.rpg_constelacoes_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_constelacoes_templates
create table if not exists public.rpg_constelacoes_templates (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_constelacoes_templates enable row level security;
drop trigger if exists trg_rpg_constelacoes_templates_updated on public.rpg_constelacoes_templates;
create trigger trg_rpg_constelacoes_templates_updated before update on public.rpg_constelacoes_templates for each row execute function public.set_updated_at();

-- origem Firestore: rpg_de_mesa
create table if not exists public.rpg_de_mesa (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_de_mesa enable row level security;
drop trigger if exists trg_rpg_de_mesa_updated on public.rpg_de_mesa;
create trigger trg_rpg_de_mesa_updated before update on public.rpg_de_mesa for each row execute function public.set_updated_at();

-- origem Firestore: rpg_de_mesa/{id}/dadosPessoais
create table if not exists public.rpg_de_mesa_dadospessoais (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
alter table public.rpg_de_mesa_dadospessoais enable row level security;
drop trigger if exists trg_rpg_de_mesa_dadospessoais_updated on public.rpg_de_mesa_dadospessoais;
create trigger trg_rpg_de_mesa_dadospessoais_updated before update on public.rpg_de_mesa_dadospessoais for each row execute function public.set_updated_at();

-- origem Firestore: rpg_dungeons
create table if not exists public.rpg_dungeons (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_dungeons enable row level security;
drop trigger if exists trg_rpg_dungeons_updated on public.rpg_dungeons;
create trigger trg_rpg_dungeons_updated before update on public.rpg_dungeons for each row execute function public.set_updated_at();

-- origem Firestore: rpg_dungeons_backup
create table if not exists public.rpg_dungeons_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_dungeons_backup enable row level security;
drop trigger if exists trg_rpg_dungeons_backup_updated on public.rpg_dungeons_backup;
create trigger trg_rpg_dungeons_backup_updated before update on public.rpg_dungeons_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_economia_vendas
create table if not exists public.rpg_economia_vendas (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_economia_vendas enable row level security;
drop trigger if exists trg_rpg_economia_vendas_updated on public.rpg_economia_vendas;
create trigger trg_rpg_economia_vendas_updated before update on public.rpg_economia_vendas for each row execute function public.set_updated_at();

-- origem Firestore: rpg_economia_vendas_backup
create table if not exists public.rpg_economia_vendas_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_economia_vendas_backup enable row level security;
drop trigger if exists trg_rpg_economia_vendas_backup_updated on public.rpg_economia_vendas_backup;
create trigger trg_rpg_economia_vendas_backup_updated before update on public.rpg_economia_vendas_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_efeitosGerais
create table if not exists public.rpg_efeitosgerais (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_efeitosgerais enable row level security;
drop trigger if exists trg_rpg_efeitosgerais_updated on public.rpg_efeitosgerais;
create trigger trg_rpg_efeitosgerais_updated before update on public.rpg_efeitosgerais for each row execute function public.set_updated_at();

-- origem Firestore: rpg_efeitosGerais_backup
create table if not exists public.rpg_efeitosgerais_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_efeitosgerais_backup enable row level security;
drop trigger if exists trg_rpg_efeitosgerais_backup_updated on public.rpg_efeitosgerais_backup;
create trigger trg_rpg_efeitosgerais_backup_updated before update on public.rpg_efeitosgerais_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_efeitoTipos
create table if not exists public.rpg_efeitotipos (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_efeitotipos enable row level security;
drop trigger if exists trg_rpg_efeitotipos_updated on public.rpg_efeitotipos;
create trigger trg_rpg_efeitotipos_updated before update on public.rpg_efeitotipos for each row execute function public.set_updated_at();

-- origem Firestore: rpg_efeitoTipos_backup
create table if not exists public.rpg_efeitotipos_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_efeitotipos_backup enable row level security;
drop trigger if exists trg_rpg_efeitotipos_backup_updated on public.rpg_efeitotipos_backup;
create trigger trg_rpg_efeitotipos_backup_updated before update on public.rpg_efeitotipos_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_entidadesPoderosas
create table if not exists public.rpg_entidadespoderosas (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_entidadespoderosas enable row level security;
drop trigger if exists trg_rpg_entidadespoderosas_updated on public.rpg_entidadespoderosas;
create trigger trg_rpg_entidadespoderosas_updated before update on public.rpg_entidadespoderosas for each row execute function public.set_updated_at();

-- origem Firestore: rpg_entidadesPoderosas_backup
create table if not exists public.rpg_entidadespoderosas_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_entidadespoderosas_backup enable row level security;
drop trigger if exists trg_rpg_entidadespoderosas_backup_updated on public.rpg_entidadespoderosas_backup;
create trigger trg_rpg_entidadespoderosas_backup_updated before update on public.rpg_entidadespoderosas_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_estabelecimentos_templates
create table if not exists public.rpg_estabelecimentos_templates (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_estabelecimentos_templates enable row level security;
drop trigger if exists trg_rpg_estabelecimentos_templates_updated on public.rpg_estabelecimentos_templates;
create trigger trg_rpg_estabelecimentos_templates_updated before update on public.rpg_estabelecimentos_templates for each row execute function public.set_updated_at();

-- origem Firestore: rpg_events
create table if not exists public.rpg_events (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_events enable row level security;
drop trigger if exists trg_rpg_events_updated on public.rpg_events;
create trigger trg_rpg_events_updated before update on public.rpg_events for each row execute function public.set_updated_at();

-- origem Firestore: rpg_events_backup
create table if not exists public.rpg_events_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_events_backup enable row level security;
drop trigger if exists trg_rpg_events_backup_updated on public.rpg_events_backup;
create trigger trg_rpg_events_backup_updated before update on public.rpg_events_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_fichas
create table if not exists public.rpg_fichas (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_fichas enable row level security;
drop trigger if exists trg_rpg_fichas_updated on public.rpg_fichas;
create trigger trg_rpg_fichas_updated before update on public.rpg_fichas for each row execute function public.set_updated_at();

-- origem Firestore: rpg_fichas_backup
create table if not exists public.rpg_fichas_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_fichas_backup enable row level security;
drop trigger if exists trg_rpg_fichas_backup_updated on public.rpg_fichas_backup;
create trigger trg_rpg_fichas_backup_updated before update on public.rpg_fichas_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_fichasNPCMonstros
create table if not exists public.rpg_fichasnpcmonstros (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_fichasnpcmonstros enable row level security;
drop trigger if exists trg_rpg_fichasnpcmonstros_updated on public.rpg_fichasnpcmonstros;
create trigger trg_rpg_fichasnpcmonstros_updated before update on public.rpg_fichasnpcmonstros for each row execute function public.set_updated_at();

-- origem Firestore: rpg_fichasNPCMonstros_backup
create table if not exists public.rpg_fichasnpcmonstros_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_fichasnpcmonstros_backup enable row level security;
drop trigger if exists trg_rpg_fichasnpcmonstros_backup_updated on public.rpg_fichasnpcmonstros_backup;
create trigger trg_rpg_fichasnpcmonstros_backup_updated before update on public.rpg_fichasnpcmonstros_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_GrimorioDeItens
create table if not exists public.rpg_grimoriodeitens (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_grimoriodeitens enable row level security;
drop trigger if exists trg_rpg_grimoriodeitens_updated on public.rpg_grimoriodeitens;
create trigger trg_rpg_grimoriodeitens_updated before update on public.rpg_grimoriodeitens for each row execute function public.set_updated_at();

-- origem Firestore: rpg_GrimorioDeItens_backup
create table if not exists public.rpg_grimoriodeitens_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_grimoriodeitens_backup enable row level security;
drop trigger if exists trg_rpg_grimoriodeitens_backup_updated on public.rpg_grimoriodeitens_backup;
create trigger trg_rpg_grimoriodeitens_backup_updated before update on public.rpg_grimoriodeitens_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_group_locations
create table if not exists public.rpg_group_locations (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_group_locations enable row level security;
drop trigger if exists trg_rpg_group_locations_updated on public.rpg_group_locations;
create trigger trg_rpg_group_locations_updated before update on public.rpg_group_locations for each row execute function public.set_updated_at();

-- origem Firestore: rpg_group_locations_backup
create table if not exists public.rpg_group_locations_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_group_locations_backup enable row level security;
drop trigger if exists trg_rpg_group_locations_backup_updated on public.rpg_group_locations_backup;
create trigger trg_rpg_group_locations_backup_updated before update on public.rpg_group_locations_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_habilidades
create table if not exists public.rpg_habilidades (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_habilidades enable row level security;
drop trigger if exists trg_rpg_habilidades_updated on public.rpg_habilidades;
create trigger trg_rpg_habilidades_updated before update on public.rpg_habilidades for each row execute function public.set_updated_at();

-- origem Firestore: rpg_habilidades_backup
create table if not exists public.rpg_habilidades_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_habilidades_backup enable row level security;
drop trigger if exists trg_rpg_habilidades_backup_updated on public.rpg_habilidades_backup;
create trigger trg_rpg_habilidades_backup_updated before update on public.rpg_habilidades_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_habilidadesEspirito
create table if not exists public.rpg_habilidadesespirito (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_habilidadesespirito enable row level security;
drop trigger if exists trg_rpg_habilidadesespirito_updated on public.rpg_habilidadesespirito;
create trigger trg_rpg_habilidadesespirito_updated before update on public.rpg_habilidadesespirito for each row execute function public.set_updated_at();

-- origem Firestore: rpg_habilidadesEspirito_backup
create table if not exists public.rpg_habilidadesespirito_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_habilidadesespirito_backup enable row level security;
drop trigger if exists trg_rpg_habilidadesespirito_backup_updated on public.rpg_habilidadesespirito_backup;
create trigger trg_rpg_habilidadesespirito_backup_updated before update on public.rpg_habilidadesespirito_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_habilidadesPet
create table if not exists public.rpg_habilidadespet (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_habilidadespet enable row level security;
drop trigger if exists trg_rpg_habilidadespet_updated on public.rpg_habilidadespet;
create trigger trg_rpg_habilidadespet_updated before update on public.rpg_habilidadespet for each row execute function public.set_updated_at();

-- origem Firestore: rpg_habilidadesPet_backup
create table if not exists public.rpg_habilidadespet_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_habilidadespet_backup enable row level security;
drop trigger if exists trg_rpg_habilidadespet_backup_updated on public.rpg_habilidadespet_backup;
create trigger trg_rpg_habilidadespet_backup_updated before update on public.rpg_habilidadespet_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_isolated_encounters
create table if not exists public.rpg_isolated_encounters (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_isolated_encounters enable row level security;
drop trigger if exists trg_rpg_isolated_encounters_updated on public.rpg_isolated_encounters;
create trigger trg_rpg_isolated_encounters_updated before update on public.rpg_isolated_encounters for each row execute function public.set_updated_at();

-- origem Firestore: rpg_item_tiers
create table if not exists public.rpg_item_tiers (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_item_tiers enable row level security;
drop trigger if exists trg_rpg_item_tiers_updated on public.rpg_item_tiers;
create trigger trg_rpg_item_tiers_updated before update on public.rpg_item_tiers for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itemMateriais
create table if not exists public.rpg_itemmateriais (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itemmateriais enable row level security;
drop trigger if exists trg_rpg_itemmateriais_updated on public.rpg_itemmateriais;
create trigger trg_rpg_itemmateriais_updated before update on public.rpg_itemmateriais for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itemMateriais_backup
create table if not exists public.rpg_itemmateriais_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itemmateriais_backup enable row level security;
drop trigger if exists trg_rpg_itemmateriais_backup_updated on public.rpg_itemmateriais_backup;
create trigger trg_rpg_itemmateriais_backup_updated before update on public.rpg_itemmateriais_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itemSets
create table if not exists public.rpg_itemsets (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itemsets enable row level security;
drop trigger if exists trg_rpg_itemsets_updated on public.rpg_itemsets;
create trigger trg_rpg_itemsets_updated before update on public.rpg_itemsets for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itemSets_backup
create table if not exists public.rpg_itemsets_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itemsets_backup enable row level security;
drop trigger if exists trg_rpg_itemsets_backup_updated on public.rpg_itemsets_backup;
create trigger trg_rpg_itemsets_backup_updated before update on public.rpg_itemsets_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itemTipos
create table if not exists public.rpg_itemtipos (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itemtipos enable row level security;
drop trigger if exists trg_rpg_itemtipos_updated on public.rpg_itemtipos;
create trigger trg_rpg_itemtipos_updated before update on public.rpg_itemtipos for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itemTipos_backup
create table if not exists public.rpg_itemtipos_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itemtipos_backup enable row level security;
drop trigger if exists trg_rpg_itemtipos_backup_updated on public.rpg_itemtipos_backup;
create trigger trg_rpg_itemtipos_backup_updated before update on public.rpg_itemtipos_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itensCadastrados
create table if not exists public.rpg_itenscadastrados (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itenscadastrados enable row level security;
drop trigger if exists trg_rpg_itenscadastrados_updated on public.rpg_itenscadastrados;
create trigger trg_rpg_itenscadastrados_updated before update on public.rpg_itenscadastrados for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itensCadastrados_backup
create table if not exists public.rpg_itenscadastrados_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itenscadastrados_backup enable row level security;
drop trigger if exists trg_rpg_itenscadastrados_backup_updated on public.rpg_itenscadastrados_backup;
create trigger trg_rpg_itenscadastrados_backup_updated before update on public.rpg_itenscadastrados_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itensCraftados
create table if not exists public.rpg_itenscraftados (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itenscraftados enable row level security;
drop trigger if exists trg_rpg_itenscraftados_updated on public.rpg_itenscraftados;
create trigger trg_rpg_itenscraftados_updated before update on public.rpg_itenscraftados for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itensCraftados_backup
create table if not exists public.rpg_itenscraftados_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itenscraftados_backup enable row level security;
drop trigger if exists trg_rpg_itenscraftados_backup_updated on public.rpg_itenscraftados_backup;
create trigger trg_rpg_itenscraftados_backup_updated before update on public.rpg_itenscraftados_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itensMochila
create table if not exists public.rpg_itensmochila (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itensmochila enable row level security;
drop trigger if exists trg_rpg_itensmochila_updated on public.rpg_itensmochila;
create trigger trg_rpg_itensmochila_updated before update on public.rpg_itensmochila for each row execute function public.set_updated_at();

-- origem Firestore: rpg_itensMochila_backup
create table if not exists public.rpg_itensmochila_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_itensmochila_backup enable row level security;
drop trigger if exists trg_rpg_itensmochila_backup_updated on public.rpg_itensmochila_backup;
create trigger trg_rpg_itensmochila_backup_updated before update on public.rpg_itensmochila_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_locations
create table if not exists public.rpg_locations (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_locations enable row level security;
drop trigger if exists trg_rpg_locations_updated on public.rpg_locations;
create trigger trg_rpg_locations_updated before update on public.rpg_locations for each row execute function public.set_updated_at();

-- origem Firestore: rpg_locations_backup
create table if not exists public.rpg_locations_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_locations_backup enable row level security;
drop trigger if exists trg_rpg_locations_backup_updated on public.rpg_locations_backup;
create trigger trg_rpg_locations_backup_updated before update on public.rpg_locations_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_lojas
create table if not exists public.rpg_lojas (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_lojas enable row level security;
drop trigger if exists trg_rpg_lojas_updated on public.rpg_lojas;
create trigger trg_rpg_lojas_updated before update on public.rpg_lojas for each row execute function public.set_updated_at();

-- origem Firestore: rpg_lojas_backup
create table if not exists public.rpg_lojas_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_lojas_backup enable row level security;
drop trigger if exists trg_rpg_lojas_backup_updated on public.rpg_lojas_backup;
create trigger trg_rpg_lojas_backup_updated before update on public.rpg_lojas_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_manual_regras
create table if not exists public.rpg_manual_regras (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_manual_regras enable row level security;
drop trigger if exists trg_rpg_manual_regras_updated on public.rpg_manual_regras;
create trigger trg_rpg_manual_regras_updated before update on public.rpg_manual_regras for each row execute function public.set_updated_at();

-- origem Firestore: rpg_noticias
create table if not exists public.rpg_noticias (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_noticias enable row level security;
drop trigger if exists trg_rpg_noticias_updated on public.rpg_noticias;
create trigger trg_rpg_noticias_updated before update on public.rpg_noticias for each row execute function public.set_updated_at();

-- origem Firestore: rpg_noticias_backup
create table if not exists public.rpg_noticias_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_noticias_backup enable row level security;
drop trigger if exists trg_rpg_noticias_backup_updated on public.rpg_noticias_backup;
create trigger trg_rpg_noticias_backup_updated before update on public.rpg_noticias_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_NpcConexoes
create table if not exists public.rpg_npcconexoes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_npcconexoes enable row level security;
drop trigger if exists trg_rpg_npcconexoes_updated on public.rpg_npcconexoes;
create trigger trg_rpg_npcconexoes_updated before update on public.rpg_npcconexoes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_Npcs
create table if not exists public.rpg_npcs (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_npcs enable row level security;
drop trigger if exists trg_rpg_npcs_updated on public.rpg_npcs;
create trigger trg_rpg_npcs_updated before update on public.rpg_npcs for each row execute function public.set_updated_at();

-- origem Firestore: rpg_Npcs_backup
create table if not exists public.rpg_npcs_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_npcs_backup enable row level security;
drop trigger if exists trg_rpg_npcs_backup_updated on public.rpg_npcs_backup;
create trigger trg_rpg_npcs_backup_updated before update on public.rpg_npcs_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_pets
create table if not exists public.rpg_pets (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_pets enable row level security;
drop trigger if exists trg_rpg_pets_updated on public.rpg_pets;
create trigger trg_rpg_pets_updated before update on public.rpg_pets for each row execute function public.set_updated_at();

-- origem Firestore: rpg_pets_backup
create table if not exists public.rpg_pets_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_pets_backup enable row level security;
drop trigger if exists trg_rpg_pets_backup_updated on public.rpg_pets_backup;
create trigger trg_rpg_pets_backup_updated before update on public.rpg_pets_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_profissoes
create table if not exists public.rpg_profissoes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_profissoes enable row level security;
drop trigger if exists trg_rpg_profissoes_updated on public.rpg_profissoes;
create trigger trg_rpg_profissoes_updated before update on public.rpg_profissoes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_profissoes_backup
create table if not exists public.rpg_profissoes_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_profissoes_backup enable row level security;
drop trigger if exists trg_rpg_profissoes_backup_updated on public.rpg_profissoes_backup;
create trigger trg_rpg_profissoes_backup_updated before update on public.rpg_profissoes_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_puzzles
create table if not exists public.rpg_puzzles (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_puzzles enable row level security;
drop trigger if exists trg_rpg_puzzles_updated on public.rpg_puzzles;
create trigger trg_rpg_puzzles_updated before update on public.rpg_puzzles for each row execute function public.set_updated_at();

-- origem Firestore: rpg_racas
create table if not exists public.rpg_racas (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_racas enable row level security;
drop trigger if exists trg_rpg_racas_updated on public.rpg_racas;
create trigger trg_rpg_racas_updated before update on public.rpg_racas for each row execute function public.set_updated_at();

-- origem Firestore: rpg_racas_backup
create table if not exists public.rpg_racas_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_racas_backup enable row level security;
drop trigger if exists trg_rpg_racas_backup_updated on public.rpg_racas_backup;
create trigger trg_rpg_racas_backup_updated before update on public.rpg_racas_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_racasMonstros
create table if not exists public.rpg_racasmonstros (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_racasmonstros enable row level security;
drop trigger if exists trg_rpg_racasmonstros_updated on public.rpg_racasmonstros;
create trigger trg_rpg_racasmonstros_updated before update on public.rpg_racasmonstros for each row execute function public.set_updated_at();

-- origem Firestore: rpg_racasMonstros_backup
create table if not exists public.rpg_racasmonstros_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_racasmonstros_backup enable row level security;
drop trigger if exists trg_rpg_racasmonstros_backup_updated on public.rpg_racasmonstros_backup;
create trigger trg_rpg_racasmonstros_backup_updated before update on public.rpg_racasmonstros_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_raridadesItens
create table if not exists public.rpg_raridadesitens (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_raridadesitens enable row level security;
drop trigger if exists trg_rpg_raridadesitens_updated on public.rpg_raridadesitens;
create trigger trg_rpg_raridadesitens_updated before update on public.rpg_raridadesitens for each row execute function public.set_updated_at();

-- origem Firestore: rpg_route_types
create table if not exists public.rpg_route_types (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_route_types enable row level security;
drop trigger if exists trg_rpg_route_types_updated on public.rpg_route_types;
create trigger trg_rpg_route_types_updated before update on public.rpg_route_types for each row execute function public.set_updated_at();

-- origem Firestore: rpg_routes
create table if not exists public.rpg_routes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_routes enable row level security;
drop trigger if exists trg_rpg_routes_updated on public.rpg_routes;
create trigger trg_rpg_routes_updated before update on public.rpg_routes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_seasons
create table if not exists public.rpg_seasons (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_seasons enable row level security;
drop trigger if exists trg_rpg_seasons_updated on public.rpg_seasons;
create trigger trg_rpg_seasons_updated before update on public.rpg_seasons for each row execute function public.set_updated_at();

-- origem Firestore: rpg_sessions
create table if not exists public.rpg_sessions (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_sessions enable row level security;
drop trigger if exists trg_rpg_sessions_updated on public.rpg_sessions;
create trigger trg_rpg_sessions_updated before update on public.rpg_sessions for each row execute function public.set_updated_at();

-- origem Firestore: rpg_sessions/{id}/chat_log
create table if not exists public.rpg_sessions_chat_log (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (parent_id, id)
);
alter table public.rpg_sessions_chat_log enable row level security;
drop trigger if exists trg_rpg_sessions_chat_log_updated on public.rpg_sessions_chat_log;
create trigger trg_rpg_sessions_chat_log_updated before update on public.rpg_sessions_chat_log for each row execute function public.set_updated_at();

-- origem Firestore: rpg_sessoes
create table if not exists public.rpg_sessoes (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_sessoes enable row level security;
drop trigger if exists trg_rpg_sessoes_updated on public.rpg_sessoes;
create trigger trg_rpg_sessoes_updated before update on public.rpg_sessoes for each row execute function public.set_updated_at();

-- origem Firestore: rpg_shop_tiers
create table if not exists public.rpg_shop_tiers (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_shop_tiers enable row level security;
drop trigger if exists trg_rpg_shop_tiers_updated on public.rpg_shop_tiers;
create trigger trg_rpg_shop_tiers_updated before update on public.rpg_shop_tiers for each row execute function public.set_updated_at();

-- origem Firestore: rpg_shop_types
create table if not exists public.rpg_shop_types (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_shop_types enable row level security;
drop trigger if exists trg_rpg_shop_types_updated on public.rpg_shop_types;
create trigger trg_rpg_shop_types_updated before update on public.rpg_shop_types for each row execute function public.set_updated_at();

-- origem Firestore: rpg_subclasses
create table if not exists public.rpg_subclasses (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_subclasses enable row level security;
drop trigger if exists trg_rpg_subclasses_updated on public.rpg_subclasses;
create trigger trg_rpg_subclasses_updated before update on public.rpg_subclasses for each row execute function public.set_updated_at();

-- origem Firestore: rpg_subclasses_backup
create table if not exists public.rpg_subclasses_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_subclasses_backup enable row level security;
drop trigger if exists trg_rpg_subclasses_backup_updated on public.rpg_subclasses_backup;
create trigger trg_rpg_subclasses_backup_updated before update on public.rpg_subclasses_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_tabelaXpEspirito
create table if not exists public.rpg_tabelaxpespirito (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_tabelaxpespirito enable row level security;
drop trigger if exists trg_rpg_tabelaxpespirito_updated on public.rpg_tabelaxpespirito;
create trigger trg_rpg_tabelaxpespirito_updated before update on public.rpg_tabelaxpespirito for each row execute function public.set_updated_at();

-- origem Firestore: rpg_tabelaXpPet
create table if not exists public.rpg_tabelaxppet (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_tabelaxppet enable row level security;
drop trigger if exists trg_rpg_tabelaxppet_updated on public.rpg_tabelaxppet;
create trigger trg_rpg_tabelaxppet_updated before update on public.rpg_tabelaxppet for each row execute function public.set_updated_at();

-- origem Firestore: rpg_terrenosBonus
create table if not exists public.rpg_terrenosbonus (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_terrenosbonus enable row level security;
drop trigger if exists trg_rpg_terrenosbonus_updated on public.rpg_terrenosbonus;
create trigger trg_rpg_terrenosbonus_updated before update on public.rpg_terrenosbonus for each row execute function public.set_updated_at();

-- origem Firestore: rpg_terrenosBonus_backup
create table if not exists public.rpg_terrenosbonus_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_terrenosbonus_backup enable row level security;
drop trigger if exists trg_rpg_terrenosbonus_backup_updated on public.rpg_terrenosbonus_backup;
create trigger trg_rpg_terrenosbonus_backup_updated before update on public.rpg_terrenosbonus_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_tiposItensMochila
create table if not exists public.rpg_tipositensmochila (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_tipositensmochila enable row level security;
drop trigger if exists trg_rpg_tipositensmochila_updated on public.rpg_tipositensmochila;
create trigger trg_rpg_tipositensmochila_updated before update on public.rpg_tipositensmochila for each row execute function public.set_updated_at();

-- origem Firestore: rpg_tiposItensMochila_backup
create table if not exists public.rpg_tipositensmochila_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_tipositensmochila_backup enable row level security;
drop trigger if exists trg_rpg_tipositensmochila_backup_updated on public.rpg_tipositensmochila_backup;
create trigger trg_rpg_tipositensmochila_backup_updated before update on public.rpg_tipositensmochila_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_users
create table if not exists public.rpg_users (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_users enable row level security;
drop trigger if exists trg_rpg_users_updated on public.rpg_users;
create trigger trg_rpg_users_updated before update on public.rpg_users for each row execute function public.set_updated_at();

-- origem Firestore: rpg_users_backup
create table if not exists public.rpg_users_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_users_backup enable row level security;
drop trigger if exists trg_rpg_users_backup_updated on public.rpg_users_backup;
create trigger trg_rpg_users_backup_updated before update on public.rpg_users_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_vantagensHabilidadesNaturais
create table if not exists public.rpg_vantagenshabilidadesnaturais (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_vantagenshabilidadesnaturais enable row level security;
drop trigger if exists trg_rpg_vantagenshabilidadesnaturais_updated on public.rpg_vantagenshabilidadesnaturais;
create trigger trg_rpg_vantagenshabilidadesnaturais_updated before update on public.rpg_vantagenshabilidadesnaturais for each row execute function public.set_updated_at();

-- origem Firestore: rpg_vantagensHabilidadesNaturais_backup
create table if not exists public.rpg_vantagenshabilidadesnaturais_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_vantagenshabilidadesnaturais_backup enable row level security;
drop trigger if exists trg_rpg_vantagenshabilidadesnaturais_backup_updated on public.rpg_vantagenshabilidadesnaturais_backup;
create trigger trg_rpg_vantagenshabilidadesnaturais_backup_updated before update on public.rpg_vantagenshabilidadesnaturais_backup for each row execute function public.set_updated_at();

-- origem Firestore: rpg_world_state
create table if not exists public.rpg_world_state (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_world_state enable row level security;
drop trigger if exists trg_rpg_world_state_updated on public.rpg_world_state;
create trigger trg_rpg_world_state_updated before update on public.rpg_world_state for each row execute function public.set_updated_at();

-- origem Firestore: rpg_world_state_backup
create table if not exists public.rpg_world_state_backup (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.rpg_world_state_backup enable row level security;
drop trigger if exists trg_rpg_world_state_backup_updated on public.rpg_world_state_backup;
create trigger trg_rpg_world_state_backup_updated before update on public.rpg_world_state_backup for each row execute function public.set_updated_at();

-- origem Firestore: setsEspeciais
create table if not exists public.setsespeciais (
  id text not null,
  data jsonb not null default '{}'::jsonb,
  parent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.setsespeciais enable row level security;
drop trigger if exists trg_setsespeciais_updated on public.setsespeciais;
create trigger trg_setsespeciais_updated before update on public.setsespeciais for each row execute function public.set_updated_at();
