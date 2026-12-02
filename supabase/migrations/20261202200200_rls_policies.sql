-- ============================================================================
-- Imperiall World · políticas RLS (geradas por tools/migration/apply_rls_rpg.py)
-- Papéis: is_admin() (Painel Admin), is_mestre() (Ao Mestre), is_authenticated() (jogador).
-- Tabelas *_backup e não mapeadas: só admin. Idempotente.
-- ============================================================================

alter table public."historias_mestre" enable row level security;
drop policy if exists "historias_mestre_all" on public."historias_mestre";
drop policy if exists "historias_mestre_sel" on public."historias_mestre";
drop policy if exists "historias_mestre_ins" on public."historias_mestre";
drop policy if exists "historias_mestre_upd" on public."historias_mestre";
drop policy if exists "historias_mestre_del" on public."historias_mestre";
create policy "historias_mestre_sel" on public."historias_mestre" for select to anon, authenticated using (data->>'idMestre' = (select public.app_uid()) or data->>'isPublic' = 'true' or (select public.is_admin()));
create policy "historias_mestre_ins" on public."historias_mestre" for insert to anon, authenticated with check (data->>'idMestre' = (select public.app_uid()) or (select public.is_admin()));
create policy "historias_mestre_upd" on public."historias_mestre" for update to anon, authenticated using (data->>'idMestre' = (select public.app_uid()) or (select public.is_admin())) with check (data->>'idMestre' = (select public.app_uid()) or (select public.is_admin()));
create policy "historias_mestre_del" on public."historias_mestre" for delete to anon, authenticated using (data->>'idMestre' = (select public.app_uid()) or (select public.is_admin()));

alter table public."musicas_rpg" enable row level security;
drop policy if exists "musicas_rpg_all" on public."musicas_rpg";
drop policy if exists "musicas_rpg_sel" on public."musicas_rpg";
drop policy if exists "musicas_rpg_ins" on public."musicas_rpg";
drop policy if exists "musicas_rpg_upd" on public."musicas_rpg";
drop policy if exists "musicas_rpg_del" on public."musicas_rpg";
create policy "musicas_rpg_sel" on public."musicas_rpg" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "musicas_rpg_ins" on public."musicas_rpg" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "musicas_rpg_upd" on public."musicas_rpg" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "musicas_rpg_del" on public."musicas_rpg" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_aliados_templates" enable row level security;
drop policy if exists "rpg_aliados_templates_all" on public."rpg_aliados_templates";
drop policy if exists "rpg_aliados_templates_sel" on public."rpg_aliados_templates";
drop policy if exists "rpg_aliados_templates_ins" on public."rpg_aliados_templates";
drop policy if exists "rpg_aliados_templates_upd" on public."rpg_aliados_templates";
drop policy if exists "rpg_aliados_templates_del" on public."rpg_aliados_templates";
create policy "rpg_aliados_templates_sel" on public."rpg_aliados_templates" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_aliados_templates_ins" on public."rpg_aliados_templates" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_aliados_templates_upd" on public."rpg_aliados_templates" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_aliados_templates_del" on public."rpg_aliados_templates" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_aliados_templates_backup" enable row level security;
drop policy if exists "rpg_aliados_templates_backup_all" on public."rpg_aliados_templates_backup";
drop policy if exists "rpg_aliados_templates_backup_sel" on public."rpg_aliados_templates_backup";
drop policy if exists "rpg_aliados_templates_backup_ins" on public."rpg_aliados_templates_backup";
drop policy if exists "rpg_aliados_templates_backup_upd" on public."rpg_aliados_templates_backup";
drop policy if exists "rpg_aliados_templates_backup_del" on public."rpg_aliados_templates_backup";
create policy "rpg_aliados_templates_backup_sel" on public."rpg_aliados_templates_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_aliados_templates_backup_ins" on public."rpg_aliados_templates_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_aliados_templates_backup_upd" on public."rpg_aliados_templates_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_aliados_templates_backup_del" on public."rpg_aliados_templates_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_armasespirituais" enable row level security;
drop policy if exists "rpg_armasespirituais_all" on public."rpg_armasespirituais";
drop policy if exists "rpg_armasespirituais_sel" on public."rpg_armasespirituais";
drop policy if exists "rpg_armasespirituais_ins" on public."rpg_armasespirituais";
drop policy if exists "rpg_armasespirituais_upd" on public."rpg_armasespirituais";
drop policy if exists "rpg_armasespirituais_del" on public."rpg_armasespirituais";
create policy "rpg_armasespirituais_sel" on public."rpg_armasespirituais" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_armasespirituais_ins" on public."rpg_armasespirituais" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_armasespirituais_upd" on public."rpg_armasespirituais" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_armasespirituais_del" on public."rpg_armasespirituais" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_armasespirituais_backup" enable row level security;
drop policy if exists "rpg_armasespirituais_backup_all" on public."rpg_armasespirituais_backup";
drop policy if exists "rpg_armasespirituais_backup_sel" on public."rpg_armasespirituais_backup";
drop policy if exists "rpg_armasespirituais_backup_ins" on public."rpg_armasespirituais_backup";
drop policy if exists "rpg_armasespirituais_backup_upd" on public."rpg_armasespirituais_backup";
drop policy if exists "rpg_armasespirituais_backup_del" on public."rpg_armasespirituais_backup";
create policy "rpg_armasespirituais_backup_sel" on public."rpg_armasespirituais_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_armasespirituais_backup_ins" on public."rpg_armasespirituais_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_armasespirituais_backup_upd" on public."rpg_armasespirituais_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_armasespirituais_backup_del" on public."rpg_armasespirituais_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_armazenamentos" enable row level security;
drop policy if exists "rpg_armazenamentos_all" on public."rpg_armazenamentos";
drop policy if exists "rpg_armazenamentos_sel" on public."rpg_armazenamentos";
drop policy if exists "rpg_armazenamentos_ins" on public."rpg_armazenamentos";
drop policy if exists "rpg_armazenamentos_upd" on public."rpg_armazenamentos";
drop policy if exists "rpg_armazenamentos_del" on public."rpg_armazenamentos";
create policy "rpg_armazenamentos_sel" on public."rpg_armazenamentos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_armazenamentos_ins" on public."rpg_armazenamentos" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_armazenamentos_upd" on public."rpg_armazenamentos" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_armazenamentos_del" on public."rpg_armazenamentos" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_assentamentos" enable row level security;
drop policy if exists "rpg_assentamentos_all" on public."rpg_assentamentos";
drop policy if exists "rpg_assentamentos_sel" on public."rpg_assentamentos";
drop policy if exists "rpg_assentamentos_ins" on public."rpg_assentamentos";
drop policy if exists "rpg_assentamentos_upd" on public."rpg_assentamentos";
drop policy if exists "rpg_assentamentos_del" on public."rpg_assentamentos";
create policy "rpg_assentamentos_sel" on public."rpg_assentamentos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_assentamentos_ins" on public."rpg_assentamentos" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_assentamentos_upd" on public."rpg_assentamentos" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_assentamentos_del" on public."rpg_assentamentos" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_assentamentos_backup" enable row level security;
drop policy if exists "rpg_assentamentos_backup_all" on public."rpg_assentamentos_backup";
drop policy if exists "rpg_assentamentos_backup_sel" on public."rpg_assentamentos_backup";
drop policy if exists "rpg_assentamentos_backup_ins" on public."rpg_assentamentos_backup";
drop policy if exists "rpg_assentamentos_backup_upd" on public."rpg_assentamentos_backup";
drop policy if exists "rpg_assentamentos_backup_del" on public."rpg_assentamentos_backup";
create policy "rpg_assentamentos_backup_sel" on public."rpg_assentamentos_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_assentamentos_backup_ins" on public."rpg_assentamentos_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_assentamentos_backup_upd" on public."rpg_assentamentos_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_assentamentos_backup_del" on public."rpg_assentamentos_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_assentamentos_estabelecimentos" enable row level security;
drop policy if exists "rpg_assentamentos_estabelecimentos_all" on public."rpg_assentamentos_estabelecimentos";
drop policy if exists "rpg_assentamentos_estabelecimentos_sel" on public."rpg_assentamentos_estabelecimentos";
drop policy if exists "rpg_assentamentos_estabelecimentos_ins" on public."rpg_assentamentos_estabelecimentos";
drop policy if exists "rpg_assentamentos_estabelecimentos_upd" on public."rpg_assentamentos_estabelecimentos";
drop policy if exists "rpg_assentamentos_estabelecimentos_del" on public."rpg_assentamentos_estabelecimentos";
create policy "rpg_assentamentos_estabelecimentos_sel" on public."rpg_assentamentos_estabelecimentos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_assentamentos_estabelecimentos_ins" on public."rpg_assentamentos_estabelecimentos" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_assentamentos_estabelecimentos_upd" on public."rpg_assentamentos_estabelecimentos" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_assentamentos_estabelecimentos_del" on public."rpg_assentamentos_estabelecimentos" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_assentamentos_missoes" enable row level security;
drop policy if exists "rpg_assentamentos_missoes_all" on public."rpg_assentamentos_missoes";
drop policy if exists "rpg_assentamentos_missoes_sel" on public."rpg_assentamentos_missoes";
drop policy if exists "rpg_assentamentos_missoes_ins" on public."rpg_assentamentos_missoes";
drop policy if exists "rpg_assentamentos_missoes_upd" on public."rpg_assentamentos_missoes";
drop policy if exists "rpg_assentamentos_missoes_del" on public."rpg_assentamentos_missoes";
create policy "rpg_assentamentos_missoes_sel" on public."rpg_assentamentos_missoes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_assentamentos_missoes_ins" on public."rpg_assentamentos_missoes" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_assentamentos_missoes_upd" on public."rpg_assentamentos_missoes" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_assentamentos_missoes_del" on public."rpg_assentamentos_missoes" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_atributos" enable row level security;
drop policy if exists "rpg_atributos_all" on public."rpg_atributos";
drop policy if exists "rpg_atributos_sel" on public."rpg_atributos";
drop policy if exists "rpg_atributos_ins" on public."rpg_atributos";
drop policy if exists "rpg_atributos_upd" on public."rpg_atributos";
drop policy if exists "rpg_atributos_del" on public."rpg_atributos";
create policy "rpg_atributos_sel" on public."rpg_atributos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_atributos_ins" on public."rpg_atributos" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_atributos_upd" on public."rpg_atributos" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_atributos_del" on public."rpg_atributos" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_atualizacoes_sistema" enable row level security;
drop policy if exists "rpg_atualizacoes_sistema_all" on public."rpg_atualizacoes_sistema";
drop policy if exists "rpg_atualizacoes_sistema_sel" on public."rpg_atualizacoes_sistema";
drop policy if exists "rpg_atualizacoes_sistema_ins" on public."rpg_atualizacoes_sistema";
drop policy if exists "rpg_atualizacoes_sistema_upd" on public."rpg_atualizacoes_sistema";
drop policy if exists "rpg_atualizacoes_sistema_del" on public."rpg_atualizacoes_sistema";
create policy "rpg_atualizacoes_sistema_sel" on public."rpg_atualizacoes_sistema" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_atualizacoes_sistema_ins" on public."rpg_atualizacoes_sistema" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_atualizacoes_sistema_upd" on public."rpg_atualizacoes_sistema" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_atualizacoes_sistema_del" on public."rpg_atualizacoes_sistema" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_atualizacoes_sistema_backup" enable row level security;
drop policy if exists "rpg_atualizacoes_sistema_backup_all" on public."rpg_atualizacoes_sistema_backup";
drop policy if exists "rpg_atualizacoes_sistema_backup_sel" on public."rpg_atualizacoes_sistema_backup";
drop policy if exists "rpg_atualizacoes_sistema_backup_ins" on public."rpg_atualizacoes_sistema_backup";
drop policy if exists "rpg_atualizacoes_sistema_backup_upd" on public."rpg_atualizacoes_sistema_backup";
drop policy if exists "rpg_atualizacoes_sistema_backup_del" on public."rpg_atualizacoes_sistema_backup";
create policy "rpg_atualizacoes_sistema_backup_sel" on public."rpg_atualizacoes_sistema_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_atualizacoes_sistema_backup_ins" on public."rpg_atualizacoes_sistema_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_atualizacoes_sistema_backup_upd" on public."rpg_atualizacoes_sistema_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_atualizacoes_sistema_backup_del" on public."rpg_atualizacoes_sistema_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_balanceamento_itens_precos_geral" enable row level security;
drop policy if exists "rpg_balanceamento_itens_precos_geral_all" on public."rpg_balanceamento_itens_precos_geral";
drop policy if exists "rpg_balanceamento_itens_precos_geral_sel" on public."rpg_balanceamento_itens_precos_geral";
drop policy if exists "rpg_balanceamento_itens_precos_geral_ins" on public."rpg_balanceamento_itens_precos_geral";
drop policy if exists "rpg_balanceamento_itens_precos_geral_upd" on public."rpg_balanceamento_itens_precos_geral";
drop policy if exists "rpg_balanceamento_itens_precos_geral_del" on public."rpg_balanceamento_itens_precos_geral";
create policy "rpg_balanceamento_itens_precos_geral_sel" on public."rpg_balanceamento_itens_precos_geral" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_balanceamento_itens_precos_geral_ins" on public."rpg_balanceamento_itens_precos_geral" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_balanceamento_itens_precos_geral_upd" on public."rpg_balanceamento_itens_precos_geral" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_balanceamento_itens_precos_geral_del" on public."rpg_balanceamento_itens_precos_geral" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_chat_mensagens" enable row level security;
drop policy if exists "rpg_chat_mensagens_all" on public."rpg_chat_mensagens";
drop policy if exists "rpg_chat_mensagens_sel" on public."rpg_chat_mensagens";
drop policy if exists "rpg_chat_mensagens_ins" on public."rpg_chat_mensagens";
drop policy if exists "rpg_chat_mensagens_upd" on public."rpg_chat_mensagens";
drop policy if exists "rpg_chat_mensagens_del" on public."rpg_chat_mensagens";
create policy "rpg_chat_mensagens_sel" on public."rpg_chat_mensagens" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_chat_mensagens_ins" on public."rpg_chat_mensagens" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_chat_mensagens_upd" on public."rpg_chat_mensagens" for update to anon, authenticated using (false) with check (false);
create policy "rpg_chat_mensagens_del" on public."rpg_chat_mensagens" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_classes" enable row level security;
drop policy if exists "rpg_classes_all" on public."rpg_classes";
drop policy if exists "rpg_classes_sel" on public."rpg_classes";
drop policy if exists "rpg_classes_ins" on public."rpg_classes";
drop policy if exists "rpg_classes_upd" on public."rpg_classes";
drop policy if exists "rpg_classes_del" on public."rpg_classes";
create policy "rpg_classes_sel" on public."rpg_classes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_classes_ins" on public."rpg_classes" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_classes_upd" on public."rpg_classes" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_classes_del" on public."rpg_classes" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_classes_backup" enable row level security;
drop policy if exists "rpg_classes_backup_all" on public."rpg_classes_backup";
drop policy if exists "rpg_classes_backup_sel" on public."rpg_classes_backup";
drop policy if exists "rpg_classes_backup_ins" on public."rpg_classes_backup";
drop policy if exists "rpg_classes_backup_upd" on public."rpg_classes_backup";
drop policy if exists "rpg_classes_backup_del" on public."rpg_classes_backup";
create policy "rpg_classes_backup_sel" on public."rpg_classes_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_classes_backup_ins" on public."rpg_classes_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_classes_backup_upd" on public."rpg_classes_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_classes_backup_del" on public."rpg_classes_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_combate_ativo" enable row level security;
drop policy if exists "rpg_combate_ativo_all" on public."rpg_combate_ativo";
drop policy if exists "rpg_combate_ativo_sel" on public."rpg_combate_ativo";
drop policy if exists "rpg_combate_ativo_ins" on public."rpg_combate_ativo";
drop policy if exists "rpg_combate_ativo_upd" on public."rpg_combate_ativo";
drop policy if exists "rpg_combate_ativo_del" on public."rpg_combate_ativo";
create policy "rpg_combate_ativo_sel" on public."rpg_combate_ativo" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_combate_ativo_ins" on public."rpg_combate_ativo" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_combate_ativo_upd" on public."rpg_combate_ativo" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_combate_ativo_del" on public."rpg_combate_ativo" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_combates" enable row level security;
drop policy if exists "rpg_combates_all" on public."rpg_combates";
drop policy if exists "rpg_combates_sel" on public."rpg_combates";
drop policy if exists "rpg_combates_ins" on public."rpg_combates";
drop policy if exists "rpg_combates_upd" on public."rpg_combates";
drop policy if exists "rpg_combates_del" on public."rpg_combates";
create policy "rpg_combates_sel" on public."rpg_combates" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_combates_ins" on public."rpg_combates" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_combates_upd" on public."rpg_combates" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_combates_del" on public."rpg_combates" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_combates_logcombate" enable row level security;
drop policy if exists "rpg_combates_logcombate_all" on public."rpg_combates_logcombate";
drop policy if exists "rpg_combates_logcombate_sel" on public."rpg_combates_logcombate";
drop policy if exists "rpg_combates_logcombate_ins" on public."rpg_combates_logcombate";
drop policy if exists "rpg_combates_logcombate_upd" on public."rpg_combates_logcombate";
drop policy if exists "rpg_combates_logcombate_del" on public."rpg_combates_logcombate";
create policy "rpg_combates_logcombate_sel" on public."rpg_combates_logcombate" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_combates_logcombate_ins" on public."rpg_combates_logcombate" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_combates_logcombate_upd" on public."rpg_combates_logcombate" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_combates_logcombate_del" on public."rpg_combates_logcombate" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_combates_participantes" enable row level security;
drop policy if exists "rpg_combates_participantes_all" on public."rpg_combates_participantes";
drop policy if exists "rpg_combates_participantes_sel" on public."rpg_combates_participantes";
drop policy if exists "rpg_combates_participantes_ins" on public."rpg_combates_participantes";
drop policy if exists "rpg_combates_participantes_upd" on public."rpg_combates_participantes";
drop policy if exists "rpg_combates_participantes_del" on public."rpg_combates_participantes";
create policy "rpg_combates_participantes_sel" on public."rpg_combates_participantes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_combates_participantes_ins" on public."rpg_combates_participantes" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_combates_participantes_upd" on public."rpg_combates_participantes" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_combates_participantes_del" on public."rpg_combates_participantes" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_configuracao_randomizacao_lojas" enable row level security;
drop policy if exists "rpg_configuracao_randomizacao_lojas_all" on public."rpg_configuracao_randomizacao_lojas";
drop policy if exists "rpg_configuracao_randomizacao_lojas_sel" on public."rpg_configuracao_randomizacao_lojas";
drop policy if exists "rpg_configuracao_randomizacao_lojas_ins" on public."rpg_configuracao_randomizacao_lojas";
drop policy if exists "rpg_configuracao_randomizacao_lojas_upd" on public."rpg_configuracao_randomizacao_lojas";
drop policy if exists "rpg_configuracao_randomizacao_lojas_del" on public."rpg_configuracao_randomizacao_lojas";
create policy "rpg_configuracao_randomizacao_lojas_sel" on public."rpg_configuracao_randomizacao_lojas" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_configuracao_randomizacao_lojas_ins" on public."rpg_configuracao_randomizacao_lojas" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_configuracao_randomizacao_lojas_upd" on public."rpg_configuracao_randomizacao_lojas" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_configuracao_randomizacao_lojas_del" on public."rpg_configuracao_randomizacao_lojas" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_configuracoes" enable row level security;
drop policy if exists "rpg_configuracoes_all" on public."rpg_configuracoes";
drop policy if exists "rpg_configuracoes_sel" on public."rpg_configuracoes";
drop policy if exists "rpg_configuracoes_ins" on public."rpg_configuracoes";
drop policy if exists "rpg_configuracoes_upd" on public."rpg_configuracoes";
drop policy if exists "rpg_configuracoes_del" on public."rpg_configuracoes";
create policy "rpg_configuracoes_sel" on public."rpg_configuracoes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_configuracoes_ins" on public."rpg_configuracoes" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_configuracoes_upd" on public."rpg_configuracoes" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_configuracoes_del" on public."rpg_configuracoes" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_constelacoes_backup" enable row level security;
drop policy if exists "rpg_constelacoes_backup_all" on public."rpg_constelacoes_backup";
drop policy if exists "rpg_constelacoes_backup_sel" on public."rpg_constelacoes_backup";
drop policy if exists "rpg_constelacoes_backup_ins" on public."rpg_constelacoes_backup";
drop policy if exists "rpg_constelacoes_backup_upd" on public."rpg_constelacoes_backup";
drop policy if exists "rpg_constelacoes_backup_del" on public."rpg_constelacoes_backup";
create policy "rpg_constelacoes_backup_sel" on public."rpg_constelacoes_backup" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_constelacoes_backup_ins" on public."rpg_constelacoes_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_constelacoes_backup_upd" on public."rpg_constelacoes_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_constelacoes_backup_del" on public."rpg_constelacoes_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_constelacoes_templates" enable row level security;
drop policy if exists "rpg_constelacoes_templates_all" on public."rpg_constelacoes_templates";
drop policy if exists "rpg_constelacoes_templates_sel" on public."rpg_constelacoes_templates";
drop policy if exists "rpg_constelacoes_templates_ins" on public."rpg_constelacoes_templates";
drop policy if exists "rpg_constelacoes_templates_upd" on public."rpg_constelacoes_templates";
drop policy if exists "rpg_constelacoes_templates_del" on public."rpg_constelacoes_templates";
create policy "rpg_constelacoes_templates_sel" on public."rpg_constelacoes_templates" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_constelacoes_templates_ins" on public."rpg_constelacoes_templates" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_constelacoes_templates_upd" on public."rpg_constelacoes_templates" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_constelacoes_templates_del" on public."rpg_constelacoes_templates" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_de_mesa" enable row level security;
drop policy if exists "rpg_de_mesa_all" on public."rpg_de_mesa";
drop policy if exists "rpg_de_mesa_sel" on public."rpg_de_mesa";
drop policy if exists "rpg_de_mesa_ins" on public."rpg_de_mesa";
drop policy if exists "rpg_de_mesa_upd" on public."rpg_de_mesa";
drop policy if exists "rpg_de_mesa_del" on public."rpg_de_mesa";
create policy "rpg_de_mesa_sel" on public."rpg_de_mesa" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_de_mesa_ins" on public."rpg_de_mesa" for insert to anon, authenticated with check (data->>'userId' = (select public.app_uid()));
create policy "rpg_de_mesa_upd" on public."rpg_de_mesa" for update to anon, authenticated using (data->>'userId' = (select public.app_uid()) or (select public.is_admin())) with check (data->>'userId' = (select public.app_uid()) or (select public.is_admin()));
create policy "rpg_de_mesa_del" on public."rpg_de_mesa" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_de_mesa_dadospessoais" enable row level security;
drop policy if exists "rpg_de_mesa_dadospessoais_all" on public."rpg_de_mesa_dadospessoais";
drop policy if exists "rpg_de_mesa_dadospessoais_sel" on public."rpg_de_mesa_dadospessoais";
drop policy if exists "rpg_de_mesa_dadospessoais_ins" on public."rpg_de_mesa_dadospessoais";
drop policy if exists "rpg_de_mesa_dadospessoais_upd" on public."rpg_de_mesa_dadospessoais";
drop policy if exists "rpg_de_mesa_dadospessoais_del" on public."rpg_de_mesa_dadospessoais";
create policy "rpg_de_mesa_dadospessoais_sel" on public."rpg_de_mesa_dadospessoais" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_de_mesa_dadospessoais_ins" on public."rpg_de_mesa_dadospessoais" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_de_mesa_dadospessoais_upd" on public."rpg_de_mesa_dadospessoais" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_de_mesa_dadospessoais_del" on public."rpg_de_mesa_dadospessoais" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_dungeons" enable row level security;
drop policy if exists "rpg_dungeons_all" on public."rpg_dungeons";
drop policy if exists "rpg_dungeons_sel" on public."rpg_dungeons";
drop policy if exists "rpg_dungeons_ins" on public."rpg_dungeons";
drop policy if exists "rpg_dungeons_upd" on public."rpg_dungeons";
drop policy if exists "rpg_dungeons_del" on public."rpg_dungeons";
create policy "rpg_dungeons_sel" on public."rpg_dungeons" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_dungeons_ins" on public."rpg_dungeons" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_dungeons_upd" on public."rpg_dungeons" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_dungeons_del" on public."rpg_dungeons" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_dungeons_backup" enable row level security;
drop policy if exists "rpg_dungeons_backup_all" on public."rpg_dungeons_backup";
drop policy if exists "rpg_dungeons_backup_sel" on public."rpg_dungeons_backup";
drop policy if exists "rpg_dungeons_backup_ins" on public."rpg_dungeons_backup";
drop policy if exists "rpg_dungeons_backup_upd" on public."rpg_dungeons_backup";
drop policy if exists "rpg_dungeons_backup_del" on public."rpg_dungeons_backup";
create policy "rpg_dungeons_backup_sel" on public."rpg_dungeons_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_dungeons_backup_ins" on public."rpg_dungeons_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_dungeons_backup_upd" on public."rpg_dungeons_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_dungeons_backup_del" on public."rpg_dungeons_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_economia_vendas" enable row level security;
drop policy if exists "rpg_economia_vendas_all" on public."rpg_economia_vendas";
drop policy if exists "rpg_economia_vendas_sel" on public."rpg_economia_vendas";
drop policy if exists "rpg_economia_vendas_ins" on public."rpg_economia_vendas";
drop policy if exists "rpg_economia_vendas_upd" on public."rpg_economia_vendas";
drop policy if exists "rpg_economia_vendas_del" on public."rpg_economia_vendas";
create policy "rpg_economia_vendas_sel" on public."rpg_economia_vendas" for select to anon, authenticated using ((select public.is_mestre()));
create policy "rpg_economia_vendas_ins" on public."rpg_economia_vendas" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_economia_vendas_upd" on public."rpg_economia_vendas" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_economia_vendas_del" on public."rpg_economia_vendas" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_economia_vendas_backup" enable row level security;
drop policy if exists "rpg_economia_vendas_backup_all" on public."rpg_economia_vendas_backup";
drop policy if exists "rpg_economia_vendas_backup_sel" on public."rpg_economia_vendas_backup";
drop policy if exists "rpg_economia_vendas_backup_ins" on public."rpg_economia_vendas_backup";
drop policy if exists "rpg_economia_vendas_backup_upd" on public."rpg_economia_vendas_backup";
drop policy if exists "rpg_economia_vendas_backup_del" on public."rpg_economia_vendas_backup";
create policy "rpg_economia_vendas_backup_sel" on public."rpg_economia_vendas_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_economia_vendas_backup_ins" on public."rpg_economia_vendas_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_economia_vendas_backup_upd" on public."rpg_economia_vendas_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_economia_vendas_backup_del" on public."rpg_economia_vendas_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_efeitosgerais" enable row level security;
drop policy if exists "rpg_efeitosgerais_all" on public."rpg_efeitosgerais";
drop policy if exists "rpg_efeitosgerais_sel" on public."rpg_efeitosgerais";
drop policy if exists "rpg_efeitosgerais_ins" on public."rpg_efeitosgerais";
drop policy if exists "rpg_efeitosgerais_upd" on public."rpg_efeitosgerais";
drop policy if exists "rpg_efeitosgerais_del" on public."rpg_efeitosgerais";
create policy "rpg_efeitosgerais_sel" on public."rpg_efeitosgerais" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_efeitosgerais_ins" on public."rpg_efeitosgerais" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_efeitosgerais_upd" on public."rpg_efeitosgerais" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_efeitosgerais_del" on public."rpg_efeitosgerais" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_efeitosgerais_backup" enable row level security;
drop policy if exists "rpg_efeitosgerais_backup_all" on public."rpg_efeitosgerais_backup";
drop policy if exists "rpg_efeitosgerais_backup_sel" on public."rpg_efeitosgerais_backup";
drop policy if exists "rpg_efeitosgerais_backup_ins" on public."rpg_efeitosgerais_backup";
drop policy if exists "rpg_efeitosgerais_backup_upd" on public."rpg_efeitosgerais_backup";
drop policy if exists "rpg_efeitosgerais_backup_del" on public."rpg_efeitosgerais_backup";
create policy "rpg_efeitosgerais_backup_sel" on public."rpg_efeitosgerais_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_efeitosgerais_backup_ins" on public."rpg_efeitosgerais_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_efeitosgerais_backup_upd" on public."rpg_efeitosgerais_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_efeitosgerais_backup_del" on public."rpg_efeitosgerais_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_efeitotipos" enable row level security;
drop policy if exists "rpg_efeitotipos_all" on public."rpg_efeitotipos";
drop policy if exists "rpg_efeitotipos_sel" on public."rpg_efeitotipos";
drop policy if exists "rpg_efeitotipos_ins" on public."rpg_efeitotipos";
drop policy if exists "rpg_efeitotipos_upd" on public."rpg_efeitotipos";
drop policy if exists "rpg_efeitotipos_del" on public."rpg_efeitotipos";
create policy "rpg_efeitotipos_sel" on public."rpg_efeitotipos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_efeitotipos_ins" on public."rpg_efeitotipos" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_efeitotipos_upd" on public."rpg_efeitotipos" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_efeitotipos_del" on public."rpg_efeitotipos" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_efeitotipos_backup" enable row level security;
drop policy if exists "rpg_efeitotipos_backup_all" on public."rpg_efeitotipos_backup";
drop policy if exists "rpg_efeitotipos_backup_sel" on public."rpg_efeitotipos_backup";
drop policy if exists "rpg_efeitotipos_backup_ins" on public."rpg_efeitotipos_backup";
drop policy if exists "rpg_efeitotipos_backup_upd" on public."rpg_efeitotipos_backup";
drop policy if exists "rpg_efeitotipos_backup_del" on public."rpg_efeitotipos_backup";
create policy "rpg_efeitotipos_backup_sel" on public."rpg_efeitotipos_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_efeitotipos_backup_ins" on public."rpg_efeitotipos_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_efeitotipos_backup_upd" on public."rpg_efeitotipos_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_efeitotipos_backup_del" on public."rpg_efeitotipos_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_entidadespoderosas" enable row level security;
drop policy if exists "rpg_entidadespoderosas_all" on public."rpg_entidadespoderosas";
drop policy if exists "rpg_entidadespoderosas_sel" on public."rpg_entidadespoderosas";
drop policy if exists "rpg_entidadespoderosas_ins" on public."rpg_entidadespoderosas";
drop policy if exists "rpg_entidadespoderosas_upd" on public."rpg_entidadespoderosas";
drop policy if exists "rpg_entidadespoderosas_del" on public."rpg_entidadespoderosas";
create policy "rpg_entidadespoderosas_sel" on public."rpg_entidadespoderosas" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_entidadespoderosas_ins" on public."rpg_entidadespoderosas" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_entidadespoderosas_upd" on public."rpg_entidadespoderosas" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_entidadespoderosas_del" on public."rpg_entidadespoderosas" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_entidadespoderosas_backup" enable row level security;
drop policy if exists "rpg_entidadespoderosas_backup_all" on public."rpg_entidadespoderosas_backup";
drop policy if exists "rpg_entidadespoderosas_backup_sel" on public."rpg_entidadespoderosas_backup";
drop policy if exists "rpg_entidadespoderosas_backup_ins" on public."rpg_entidadespoderosas_backup";
drop policy if exists "rpg_entidadespoderosas_backup_upd" on public."rpg_entidadespoderosas_backup";
drop policy if exists "rpg_entidadespoderosas_backup_del" on public."rpg_entidadespoderosas_backup";
create policy "rpg_entidadespoderosas_backup_sel" on public."rpg_entidadespoderosas_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_entidadespoderosas_backup_ins" on public."rpg_entidadespoderosas_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_entidadespoderosas_backup_upd" on public."rpg_entidadespoderosas_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_entidadespoderosas_backup_del" on public."rpg_entidadespoderosas_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_estabelecimentos_templates" enable row level security;
drop policy if exists "rpg_estabelecimentos_templates_all" on public."rpg_estabelecimentos_templates";
drop policy if exists "rpg_estabelecimentos_templates_sel" on public."rpg_estabelecimentos_templates";
drop policy if exists "rpg_estabelecimentos_templates_ins" on public."rpg_estabelecimentos_templates";
drop policy if exists "rpg_estabelecimentos_templates_upd" on public."rpg_estabelecimentos_templates";
drop policy if exists "rpg_estabelecimentos_templates_del" on public."rpg_estabelecimentos_templates";
create policy "rpg_estabelecimentos_templates_sel" on public."rpg_estabelecimentos_templates" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_estabelecimentos_templates_ins" on public."rpg_estabelecimentos_templates" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_estabelecimentos_templates_upd" on public."rpg_estabelecimentos_templates" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_estabelecimentos_templates_del" on public."rpg_estabelecimentos_templates" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_events" enable row level security;
drop policy if exists "rpg_events_all" on public."rpg_events";
drop policy if exists "rpg_events_sel" on public."rpg_events";
drop policy if exists "rpg_events_ins" on public."rpg_events";
drop policy if exists "rpg_events_upd" on public."rpg_events";
drop policy if exists "rpg_events_del" on public."rpg_events";
create policy "rpg_events_sel" on public."rpg_events" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_events_ins" on public."rpg_events" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_events_upd" on public."rpg_events" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_events_del" on public."rpg_events" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_events_backup" enable row level security;
drop policy if exists "rpg_events_backup_all" on public."rpg_events_backup";
drop policy if exists "rpg_events_backup_sel" on public."rpg_events_backup";
drop policy if exists "rpg_events_backup_ins" on public."rpg_events_backup";
drop policy if exists "rpg_events_backup_upd" on public."rpg_events_backup";
drop policy if exists "rpg_events_backup_del" on public."rpg_events_backup";
create policy "rpg_events_backup_sel" on public."rpg_events_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_events_backup_ins" on public."rpg_events_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_events_backup_upd" on public."rpg_events_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_events_backup_del" on public."rpg_events_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_fichas" enable row level security;
drop policy if exists "rpg_fichas_all" on public."rpg_fichas";
drop policy if exists "rpg_fichas_sel" on public."rpg_fichas";
drop policy if exists "rpg_fichas_ins" on public."rpg_fichas";
drop policy if exists "rpg_fichas_upd" on public."rpg_fichas";
drop policy if exists "rpg_fichas_del" on public."rpg_fichas";
create policy "rpg_fichas_sel" on public."rpg_fichas" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_fichas_ins" on public."rpg_fichas" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_fichas_upd" on public."rpg_fichas" for update to anon, authenticated using (data->>'jogadorUid' = (select public.app_uid()) or (select public.is_mestre())) with check (data->>'jogadorUid' = (select public.app_uid()) or (select public.is_mestre()));
create policy "rpg_fichas_del" on public."rpg_fichas" for delete to anon, authenticated using (data->>'jogadorUid' = (select public.app_uid()) or (select public.is_admin()));

alter table public."rpg_fichas_backup" enable row level security;
drop policy if exists "rpg_fichas_backup_all" on public."rpg_fichas_backup";
drop policy if exists "rpg_fichas_backup_sel" on public."rpg_fichas_backup";
drop policy if exists "rpg_fichas_backup_ins" on public."rpg_fichas_backup";
drop policy if exists "rpg_fichas_backup_upd" on public."rpg_fichas_backup";
drop policy if exists "rpg_fichas_backup_del" on public."rpg_fichas_backup";
create policy "rpg_fichas_backup_sel" on public."rpg_fichas_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_fichas_backup_ins" on public."rpg_fichas_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_fichas_backup_upd" on public."rpg_fichas_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_fichas_backup_del" on public."rpg_fichas_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_fichasnpcmonstros" enable row level security;
drop policy if exists "rpg_fichasnpcmonstros_all" on public."rpg_fichasnpcmonstros";
drop policy if exists "rpg_fichasnpcmonstros_sel" on public."rpg_fichasnpcmonstros";
drop policy if exists "rpg_fichasnpcmonstros_ins" on public."rpg_fichasnpcmonstros";
drop policy if exists "rpg_fichasnpcmonstros_upd" on public."rpg_fichasnpcmonstros";
drop policy if exists "rpg_fichasnpcmonstros_del" on public."rpg_fichasnpcmonstros";
create policy "rpg_fichasnpcmonstros_sel" on public."rpg_fichasnpcmonstros" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_fichasnpcmonstros_ins" on public."rpg_fichasnpcmonstros" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_fichasnpcmonstros_upd" on public."rpg_fichasnpcmonstros" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_fichasnpcmonstros_del" on public."rpg_fichasnpcmonstros" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_fichasnpcmonstros_backup" enable row level security;
drop policy if exists "rpg_fichasnpcmonstros_backup_all" on public."rpg_fichasnpcmonstros_backup";
drop policy if exists "rpg_fichasnpcmonstros_backup_sel" on public."rpg_fichasnpcmonstros_backup";
drop policy if exists "rpg_fichasnpcmonstros_backup_ins" on public."rpg_fichasnpcmonstros_backup";
drop policy if exists "rpg_fichasnpcmonstros_backup_upd" on public."rpg_fichasnpcmonstros_backup";
drop policy if exists "rpg_fichasnpcmonstros_backup_del" on public."rpg_fichasnpcmonstros_backup";
create policy "rpg_fichasnpcmonstros_backup_sel" on public."rpg_fichasnpcmonstros_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_fichasnpcmonstros_backup_ins" on public."rpg_fichasnpcmonstros_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_fichasnpcmonstros_backup_upd" on public."rpg_fichasnpcmonstros_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_fichasnpcmonstros_backup_del" on public."rpg_fichasnpcmonstros_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_grimoriodeitens" enable row level security;
drop policy if exists "rpg_grimoriodeitens_all" on public."rpg_grimoriodeitens";
drop policy if exists "rpg_grimoriodeitens_sel" on public."rpg_grimoriodeitens";
drop policy if exists "rpg_grimoriodeitens_ins" on public."rpg_grimoriodeitens";
drop policy if exists "rpg_grimoriodeitens_upd" on public."rpg_grimoriodeitens";
drop policy if exists "rpg_grimoriodeitens_del" on public."rpg_grimoriodeitens";
create policy "rpg_grimoriodeitens_sel" on public."rpg_grimoriodeitens" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_grimoriodeitens_ins" on public."rpg_grimoriodeitens" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_grimoriodeitens_upd" on public."rpg_grimoriodeitens" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_grimoriodeitens_del" on public."rpg_grimoriodeitens" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_grimoriodeitens_backup" enable row level security;
drop policy if exists "rpg_grimoriodeitens_backup_all" on public."rpg_grimoriodeitens_backup";
drop policy if exists "rpg_grimoriodeitens_backup_sel" on public."rpg_grimoriodeitens_backup";
drop policy if exists "rpg_grimoriodeitens_backup_ins" on public."rpg_grimoriodeitens_backup";
drop policy if exists "rpg_grimoriodeitens_backup_upd" on public."rpg_grimoriodeitens_backup";
drop policy if exists "rpg_grimoriodeitens_backup_del" on public."rpg_grimoriodeitens_backup";
create policy "rpg_grimoriodeitens_backup_sel" on public."rpg_grimoriodeitens_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_grimoriodeitens_backup_ins" on public."rpg_grimoriodeitens_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_grimoriodeitens_backup_upd" on public."rpg_grimoriodeitens_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_grimoriodeitens_backup_del" on public."rpg_grimoriodeitens_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_group_locations" enable row level security;
drop policy if exists "rpg_group_locations_all" on public."rpg_group_locations";
drop policy if exists "rpg_group_locations_sel" on public."rpg_group_locations";
drop policy if exists "rpg_group_locations_ins" on public."rpg_group_locations";
drop policy if exists "rpg_group_locations_upd" on public."rpg_group_locations";
drop policy if exists "rpg_group_locations_del" on public."rpg_group_locations";
create policy "rpg_group_locations_sel" on public."rpg_group_locations" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_group_locations_ins" on public."rpg_group_locations" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_group_locations_upd" on public."rpg_group_locations" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_group_locations_del" on public."rpg_group_locations" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_group_locations_backup" enable row level security;
drop policy if exists "rpg_group_locations_backup_all" on public."rpg_group_locations_backup";
drop policy if exists "rpg_group_locations_backup_sel" on public."rpg_group_locations_backup";
drop policy if exists "rpg_group_locations_backup_ins" on public."rpg_group_locations_backup";
drop policy if exists "rpg_group_locations_backup_upd" on public."rpg_group_locations_backup";
drop policy if exists "rpg_group_locations_backup_del" on public."rpg_group_locations_backup";
create policy "rpg_group_locations_backup_sel" on public."rpg_group_locations_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_group_locations_backup_ins" on public."rpg_group_locations_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_group_locations_backup_upd" on public."rpg_group_locations_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_group_locations_backup_del" on public."rpg_group_locations_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_habilidades" enable row level security;
drop policy if exists "rpg_habilidades_all" on public."rpg_habilidades";
drop policy if exists "rpg_habilidades_sel" on public."rpg_habilidades";
drop policy if exists "rpg_habilidades_ins" on public."rpg_habilidades";
drop policy if exists "rpg_habilidades_upd" on public."rpg_habilidades";
drop policy if exists "rpg_habilidades_del" on public."rpg_habilidades";
create policy "rpg_habilidades_sel" on public."rpg_habilidades" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_habilidades_ins" on public."rpg_habilidades" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_habilidades_upd" on public."rpg_habilidades" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_habilidades_del" on public."rpg_habilidades" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_habilidades_backup" enable row level security;
drop policy if exists "rpg_habilidades_backup_all" on public."rpg_habilidades_backup";
drop policy if exists "rpg_habilidades_backup_sel" on public."rpg_habilidades_backup";
drop policy if exists "rpg_habilidades_backup_ins" on public."rpg_habilidades_backup";
drop policy if exists "rpg_habilidades_backup_upd" on public."rpg_habilidades_backup";
drop policy if exists "rpg_habilidades_backup_del" on public."rpg_habilidades_backup";
create policy "rpg_habilidades_backup_sel" on public."rpg_habilidades_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_habilidades_backup_ins" on public."rpg_habilidades_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_habilidades_backup_upd" on public."rpg_habilidades_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_habilidades_backup_del" on public."rpg_habilidades_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_habilidadesespirito" enable row level security;
drop policy if exists "rpg_habilidadesespirito_all" on public."rpg_habilidadesespirito";
drop policy if exists "rpg_habilidadesespirito_sel" on public."rpg_habilidadesespirito";
drop policy if exists "rpg_habilidadesespirito_ins" on public."rpg_habilidadesespirito";
drop policy if exists "rpg_habilidadesespirito_upd" on public."rpg_habilidadesespirito";
drop policy if exists "rpg_habilidadesespirito_del" on public."rpg_habilidadesespirito";
create policy "rpg_habilidadesespirito_sel" on public."rpg_habilidadesespirito" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_habilidadesespirito_ins" on public."rpg_habilidadesespirito" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_habilidadesespirito_upd" on public."rpg_habilidadesespirito" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_habilidadesespirito_del" on public."rpg_habilidadesespirito" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_habilidadesespirito_backup" enable row level security;
drop policy if exists "rpg_habilidadesespirito_backup_all" on public."rpg_habilidadesespirito_backup";
drop policy if exists "rpg_habilidadesespirito_backup_sel" on public."rpg_habilidadesespirito_backup";
drop policy if exists "rpg_habilidadesespirito_backup_ins" on public."rpg_habilidadesespirito_backup";
drop policy if exists "rpg_habilidadesespirito_backup_upd" on public."rpg_habilidadesespirito_backup";
drop policy if exists "rpg_habilidadesespirito_backup_del" on public."rpg_habilidadesespirito_backup";
create policy "rpg_habilidadesespirito_backup_sel" on public."rpg_habilidadesespirito_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_habilidadesespirito_backup_ins" on public."rpg_habilidadesespirito_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_habilidadesespirito_backup_upd" on public."rpg_habilidadesespirito_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_habilidadesespirito_backup_del" on public."rpg_habilidadesespirito_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_habilidadespet" enable row level security;
drop policy if exists "rpg_habilidadespet_all" on public."rpg_habilidadespet";
drop policy if exists "rpg_habilidadespet_sel" on public."rpg_habilidadespet";
drop policy if exists "rpg_habilidadespet_ins" on public."rpg_habilidadespet";
drop policy if exists "rpg_habilidadespet_upd" on public."rpg_habilidadespet";
drop policy if exists "rpg_habilidadespet_del" on public."rpg_habilidadespet";
create policy "rpg_habilidadespet_sel" on public."rpg_habilidadespet" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_habilidadespet_ins" on public."rpg_habilidadespet" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_habilidadespet_upd" on public."rpg_habilidadespet" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_habilidadespet_del" on public."rpg_habilidadespet" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_habilidadespet_backup" enable row level security;
drop policy if exists "rpg_habilidadespet_backup_all" on public."rpg_habilidadespet_backup";
drop policy if exists "rpg_habilidadespet_backup_sel" on public."rpg_habilidadespet_backup";
drop policy if exists "rpg_habilidadespet_backup_ins" on public."rpg_habilidadespet_backup";
drop policy if exists "rpg_habilidadespet_backup_upd" on public."rpg_habilidadespet_backup";
drop policy if exists "rpg_habilidadespet_backup_del" on public."rpg_habilidadespet_backup";
create policy "rpg_habilidadespet_backup_sel" on public."rpg_habilidadespet_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_habilidadespet_backup_ins" on public."rpg_habilidadespet_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_habilidadespet_backup_upd" on public."rpg_habilidadespet_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_habilidadespet_backup_del" on public."rpg_habilidadespet_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_isolated_encounters" enable row level security;
drop policy if exists "rpg_isolated_encounters_all" on public."rpg_isolated_encounters";
drop policy if exists "rpg_isolated_encounters_sel" on public."rpg_isolated_encounters";
drop policy if exists "rpg_isolated_encounters_ins" on public."rpg_isolated_encounters";
drop policy if exists "rpg_isolated_encounters_upd" on public."rpg_isolated_encounters";
drop policy if exists "rpg_isolated_encounters_del" on public."rpg_isolated_encounters";
create policy "rpg_isolated_encounters_sel" on public."rpg_isolated_encounters" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_isolated_encounters_ins" on public."rpg_isolated_encounters" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_isolated_encounters_upd" on public."rpg_isolated_encounters" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_isolated_encounters_del" on public."rpg_isolated_encounters" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_item_tiers" enable row level security;
drop policy if exists "rpg_item_tiers_all" on public."rpg_item_tiers";
drop policy if exists "rpg_item_tiers_sel" on public."rpg_item_tiers";
drop policy if exists "rpg_item_tiers_ins" on public."rpg_item_tiers";
drop policy if exists "rpg_item_tiers_upd" on public."rpg_item_tiers";
drop policy if exists "rpg_item_tiers_del" on public."rpg_item_tiers";
create policy "rpg_item_tiers_sel" on public."rpg_item_tiers" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_item_tiers_ins" on public."rpg_item_tiers" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_item_tiers_upd" on public."rpg_item_tiers" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_item_tiers_del" on public."rpg_item_tiers" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itemmateriais" enable row level security;
drop policy if exists "rpg_itemmateriais_all" on public."rpg_itemmateriais";
drop policy if exists "rpg_itemmateriais_sel" on public."rpg_itemmateriais";
drop policy if exists "rpg_itemmateriais_ins" on public."rpg_itemmateriais";
drop policy if exists "rpg_itemmateriais_upd" on public."rpg_itemmateriais";
drop policy if exists "rpg_itemmateriais_del" on public."rpg_itemmateriais";
create policy "rpg_itemmateriais_sel" on public."rpg_itemmateriais" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_itemmateriais_ins" on public."rpg_itemmateriais" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itemmateriais_upd" on public."rpg_itemmateriais" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itemmateriais_del" on public."rpg_itemmateriais" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itemmateriais_backup" enable row level security;
drop policy if exists "rpg_itemmateriais_backup_all" on public."rpg_itemmateriais_backup";
drop policy if exists "rpg_itemmateriais_backup_sel" on public."rpg_itemmateriais_backup";
drop policy if exists "rpg_itemmateriais_backup_ins" on public."rpg_itemmateriais_backup";
drop policy if exists "rpg_itemmateriais_backup_upd" on public."rpg_itemmateriais_backup";
drop policy if exists "rpg_itemmateriais_backup_del" on public."rpg_itemmateriais_backup";
create policy "rpg_itemmateriais_backup_sel" on public."rpg_itemmateriais_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_itemmateriais_backup_ins" on public."rpg_itemmateriais_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itemmateriais_backup_upd" on public."rpg_itemmateriais_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itemmateriais_backup_del" on public."rpg_itemmateriais_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itemsets" enable row level security;
drop policy if exists "rpg_itemsets_all" on public."rpg_itemsets";
drop policy if exists "rpg_itemsets_sel" on public."rpg_itemsets";
drop policy if exists "rpg_itemsets_ins" on public."rpg_itemsets";
drop policy if exists "rpg_itemsets_upd" on public."rpg_itemsets";
drop policy if exists "rpg_itemsets_del" on public."rpg_itemsets";
create policy "rpg_itemsets_sel" on public."rpg_itemsets" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_itemsets_ins" on public."rpg_itemsets" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itemsets_upd" on public."rpg_itemsets" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itemsets_del" on public."rpg_itemsets" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itemsets_backup" enable row level security;
drop policy if exists "rpg_itemsets_backup_all" on public."rpg_itemsets_backup";
drop policy if exists "rpg_itemsets_backup_sel" on public."rpg_itemsets_backup";
drop policy if exists "rpg_itemsets_backup_ins" on public."rpg_itemsets_backup";
drop policy if exists "rpg_itemsets_backup_upd" on public."rpg_itemsets_backup";
drop policy if exists "rpg_itemsets_backup_del" on public."rpg_itemsets_backup";
create policy "rpg_itemsets_backup_sel" on public."rpg_itemsets_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_itemsets_backup_ins" on public."rpg_itemsets_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itemsets_backup_upd" on public."rpg_itemsets_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itemsets_backup_del" on public."rpg_itemsets_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itemtipos" enable row level security;
drop policy if exists "rpg_itemtipos_all" on public."rpg_itemtipos";
drop policy if exists "rpg_itemtipos_sel" on public."rpg_itemtipos";
drop policy if exists "rpg_itemtipos_ins" on public."rpg_itemtipos";
drop policy if exists "rpg_itemtipos_upd" on public."rpg_itemtipos";
drop policy if exists "rpg_itemtipos_del" on public."rpg_itemtipos";
create policy "rpg_itemtipos_sel" on public."rpg_itemtipos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_itemtipos_ins" on public."rpg_itemtipos" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itemtipos_upd" on public."rpg_itemtipos" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itemtipos_del" on public."rpg_itemtipos" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itemtipos_backup" enable row level security;
drop policy if exists "rpg_itemtipos_backup_all" on public."rpg_itemtipos_backup";
drop policy if exists "rpg_itemtipos_backup_sel" on public."rpg_itemtipos_backup";
drop policy if exists "rpg_itemtipos_backup_ins" on public."rpg_itemtipos_backup";
drop policy if exists "rpg_itemtipos_backup_upd" on public."rpg_itemtipos_backup";
drop policy if exists "rpg_itemtipos_backup_del" on public."rpg_itemtipos_backup";
create policy "rpg_itemtipos_backup_sel" on public."rpg_itemtipos_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_itemtipos_backup_ins" on public."rpg_itemtipos_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itemtipos_backup_upd" on public."rpg_itemtipos_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itemtipos_backup_del" on public."rpg_itemtipos_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itenscadastrados" enable row level security;
drop policy if exists "rpg_itenscadastrados_all" on public."rpg_itenscadastrados";
drop policy if exists "rpg_itenscadastrados_sel" on public."rpg_itenscadastrados";
drop policy if exists "rpg_itenscadastrados_ins" on public."rpg_itenscadastrados";
drop policy if exists "rpg_itenscadastrados_upd" on public."rpg_itenscadastrados";
drop policy if exists "rpg_itenscadastrados_del" on public."rpg_itenscadastrados";
create policy "rpg_itenscadastrados_sel" on public."rpg_itenscadastrados" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_itenscadastrados_ins" on public."rpg_itenscadastrados" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_itenscadastrados_upd" on public."rpg_itenscadastrados" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_itenscadastrados_del" on public."rpg_itenscadastrados" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_itenscadastrados_backup" enable row level security;
drop policy if exists "rpg_itenscadastrados_backup_all" on public."rpg_itenscadastrados_backup";
drop policy if exists "rpg_itenscadastrados_backup_sel" on public."rpg_itenscadastrados_backup";
drop policy if exists "rpg_itenscadastrados_backup_ins" on public."rpg_itenscadastrados_backup";
drop policy if exists "rpg_itenscadastrados_backup_upd" on public."rpg_itenscadastrados_backup";
drop policy if exists "rpg_itenscadastrados_backup_del" on public."rpg_itenscadastrados_backup";
create policy "rpg_itenscadastrados_backup_sel" on public."rpg_itenscadastrados_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_itenscadastrados_backup_ins" on public."rpg_itenscadastrados_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itenscadastrados_backup_upd" on public."rpg_itenscadastrados_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itenscadastrados_backup_del" on public."rpg_itenscadastrados_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itenscraftados" enable row level security;
drop policy if exists "rpg_itenscraftados_all" on public."rpg_itenscraftados";
drop policy if exists "rpg_itenscraftados_sel" on public."rpg_itenscraftados";
drop policy if exists "rpg_itenscraftados_ins" on public."rpg_itenscraftados";
drop policy if exists "rpg_itenscraftados_upd" on public."rpg_itenscraftados";
drop policy if exists "rpg_itenscraftados_del" on public."rpg_itenscraftados";
create policy "rpg_itenscraftados_sel" on public."rpg_itenscraftados" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_itenscraftados_ins" on public."rpg_itenscraftados" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_itenscraftados_upd" on public."rpg_itenscraftados" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_itenscraftados_del" on public."rpg_itenscraftados" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_itenscraftados_backup" enable row level security;
drop policy if exists "rpg_itenscraftados_backup_all" on public."rpg_itenscraftados_backup";
drop policy if exists "rpg_itenscraftados_backup_sel" on public."rpg_itenscraftados_backup";
drop policy if exists "rpg_itenscraftados_backup_ins" on public."rpg_itenscraftados_backup";
drop policy if exists "rpg_itenscraftados_backup_upd" on public."rpg_itenscraftados_backup";
drop policy if exists "rpg_itenscraftados_backup_del" on public."rpg_itenscraftados_backup";
create policy "rpg_itenscraftados_backup_sel" on public."rpg_itenscraftados_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_itenscraftados_backup_ins" on public."rpg_itenscraftados_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itenscraftados_backup_upd" on public."rpg_itenscraftados_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itenscraftados_backup_del" on public."rpg_itenscraftados_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_itensmochila" enable row level security;
drop policy if exists "rpg_itensmochila_all" on public."rpg_itensmochila";
drop policy if exists "rpg_itensmochila_sel" on public."rpg_itensmochila";
drop policy if exists "rpg_itensmochila_ins" on public."rpg_itensmochila";
drop policy if exists "rpg_itensmochila_upd" on public."rpg_itensmochila";
drop policy if exists "rpg_itensmochila_del" on public."rpg_itensmochila";
create policy "rpg_itensmochila_sel" on public."rpg_itensmochila" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_itensmochila_ins" on public."rpg_itensmochila" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_itensmochila_upd" on public."rpg_itensmochila" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_itensmochila_del" on public."rpg_itensmochila" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_itensmochila_backup" enable row level security;
drop policy if exists "rpg_itensmochila_backup_all" on public."rpg_itensmochila_backup";
drop policy if exists "rpg_itensmochila_backup_sel" on public."rpg_itensmochila_backup";
drop policy if exists "rpg_itensmochila_backup_ins" on public."rpg_itensmochila_backup";
drop policy if exists "rpg_itensmochila_backup_upd" on public."rpg_itensmochila_backup";
drop policy if exists "rpg_itensmochila_backup_del" on public."rpg_itensmochila_backup";
create policy "rpg_itensmochila_backup_sel" on public."rpg_itensmochila_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_itensmochila_backup_ins" on public."rpg_itensmochila_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_itensmochila_backup_upd" on public."rpg_itensmochila_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_itensmochila_backup_del" on public."rpg_itensmochila_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_locations" enable row level security;
drop policy if exists "rpg_locations_all" on public."rpg_locations";
drop policy if exists "rpg_locations_sel" on public."rpg_locations";
drop policy if exists "rpg_locations_ins" on public."rpg_locations";
drop policy if exists "rpg_locations_upd" on public."rpg_locations";
drop policy if exists "rpg_locations_del" on public."rpg_locations";
create policy "rpg_locations_sel" on public."rpg_locations" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_locations_ins" on public."rpg_locations" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_locations_upd" on public."rpg_locations" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_locations_del" on public."rpg_locations" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_locations_backup" enable row level security;
drop policy if exists "rpg_locations_backup_all" on public."rpg_locations_backup";
drop policy if exists "rpg_locations_backup_sel" on public."rpg_locations_backup";
drop policy if exists "rpg_locations_backup_ins" on public."rpg_locations_backup";
drop policy if exists "rpg_locations_backup_upd" on public."rpg_locations_backup";
drop policy if exists "rpg_locations_backup_del" on public."rpg_locations_backup";
create policy "rpg_locations_backup_sel" on public."rpg_locations_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_locations_backup_ins" on public."rpg_locations_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_locations_backup_upd" on public."rpg_locations_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_locations_backup_del" on public."rpg_locations_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_lojas" enable row level security;
drop policy if exists "rpg_lojas_all" on public."rpg_lojas";
drop policy if exists "rpg_lojas_sel" on public."rpg_lojas";
drop policy if exists "rpg_lojas_ins" on public."rpg_lojas";
drop policy if exists "rpg_lojas_upd" on public."rpg_lojas";
drop policy if exists "rpg_lojas_del" on public."rpg_lojas";
create policy "rpg_lojas_sel" on public."rpg_lojas" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_lojas_ins" on public."rpg_lojas" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_lojas_upd" on public."rpg_lojas" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_lojas_del" on public."rpg_lojas" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_lojas_backup" enable row level security;
drop policy if exists "rpg_lojas_backup_all" on public."rpg_lojas_backup";
drop policy if exists "rpg_lojas_backup_sel" on public."rpg_lojas_backup";
drop policy if exists "rpg_lojas_backup_ins" on public."rpg_lojas_backup";
drop policy if exists "rpg_lojas_backup_upd" on public."rpg_lojas_backup";
drop policy if exists "rpg_lojas_backup_del" on public."rpg_lojas_backup";
create policy "rpg_lojas_backup_sel" on public."rpg_lojas_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_lojas_backup_ins" on public."rpg_lojas_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_lojas_backup_upd" on public."rpg_lojas_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_lojas_backup_del" on public."rpg_lojas_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_manual_regras" enable row level security;
drop policy if exists "rpg_manual_regras_all" on public."rpg_manual_regras";
drop policy if exists "rpg_manual_regras_sel" on public."rpg_manual_regras";
drop policy if exists "rpg_manual_regras_ins" on public."rpg_manual_regras";
drop policy if exists "rpg_manual_regras_upd" on public."rpg_manual_regras";
drop policy if exists "rpg_manual_regras_del" on public."rpg_manual_regras";
create policy "rpg_manual_regras_sel" on public."rpg_manual_regras" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_manual_regras_ins" on public."rpg_manual_regras" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_manual_regras_upd" on public."rpg_manual_regras" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_manual_regras_del" on public."rpg_manual_regras" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_noticias" enable row level security;
drop policy if exists "rpg_noticias_all" on public."rpg_noticias";
drop policy if exists "rpg_noticias_sel" on public."rpg_noticias";
drop policy if exists "rpg_noticias_ins" on public."rpg_noticias";
drop policy if exists "rpg_noticias_upd" on public."rpg_noticias";
drop policy if exists "rpg_noticias_del" on public."rpg_noticias";
create policy "rpg_noticias_sel" on public."rpg_noticias" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_noticias_ins" on public."rpg_noticias" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_noticias_upd" on public."rpg_noticias" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_noticias_del" on public."rpg_noticias" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_noticias_backup" enable row level security;
drop policy if exists "rpg_noticias_backup_all" on public."rpg_noticias_backup";
drop policy if exists "rpg_noticias_backup_sel" on public."rpg_noticias_backup";
drop policy if exists "rpg_noticias_backup_ins" on public."rpg_noticias_backup";
drop policy if exists "rpg_noticias_backup_upd" on public."rpg_noticias_backup";
drop policy if exists "rpg_noticias_backup_del" on public."rpg_noticias_backup";
create policy "rpg_noticias_backup_sel" on public."rpg_noticias_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_noticias_backup_ins" on public."rpg_noticias_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_noticias_backup_upd" on public."rpg_noticias_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_noticias_backup_del" on public."rpg_noticias_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_npcconexoes" enable row level security;
drop policy if exists "rpg_npcconexoes_all" on public."rpg_npcconexoes";
drop policy if exists "rpg_npcconexoes_sel" on public."rpg_npcconexoes";
drop policy if exists "rpg_npcconexoes_ins" on public."rpg_npcconexoes";
drop policy if exists "rpg_npcconexoes_upd" on public."rpg_npcconexoes";
drop policy if exists "rpg_npcconexoes_del" on public."rpg_npcconexoes";
create policy "rpg_npcconexoes_sel" on public."rpg_npcconexoes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_npcconexoes_ins" on public."rpg_npcconexoes" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_npcconexoes_upd" on public."rpg_npcconexoes" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_npcconexoes_del" on public."rpg_npcconexoes" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_npcs" enable row level security;
drop policy if exists "rpg_npcs_all" on public."rpg_npcs";
drop policy if exists "rpg_npcs_sel" on public."rpg_npcs";
drop policy if exists "rpg_npcs_ins" on public."rpg_npcs";
drop policy if exists "rpg_npcs_upd" on public."rpg_npcs";
drop policy if exists "rpg_npcs_del" on public."rpg_npcs";
create policy "rpg_npcs_sel" on public."rpg_npcs" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_npcs_ins" on public."rpg_npcs" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_npcs_upd" on public."rpg_npcs" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_npcs_del" on public."rpg_npcs" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_npcs_backup" enable row level security;
drop policy if exists "rpg_npcs_backup_all" on public."rpg_npcs_backup";
drop policy if exists "rpg_npcs_backup_sel" on public."rpg_npcs_backup";
drop policy if exists "rpg_npcs_backup_ins" on public."rpg_npcs_backup";
drop policy if exists "rpg_npcs_backup_upd" on public."rpg_npcs_backup";
drop policy if exists "rpg_npcs_backup_del" on public."rpg_npcs_backup";
create policy "rpg_npcs_backup_sel" on public."rpg_npcs_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_npcs_backup_ins" on public."rpg_npcs_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_npcs_backup_upd" on public."rpg_npcs_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_npcs_backup_del" on public."rpg_npcs_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_pets" enable row level security;
drop policy if exists "rpg_pets_all" on public."rpg_pets";
drop policy if exists "rpg_pets_sel" on public."rpg_pets";
drop policy if exists "rpg_pets_ins" on public."rpg_pets";
drop policy if exists "rpg_pets_upd" on public."rpg_pets";
drop policy if exists "rpg_pets_del" on public."rpg_pets";
create policy "rpg_pets_sel" on public."rpg_pets" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_pets_ins" on public."rpg_pets" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_pets_upd" on public."rpg_pets" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_pets_del" on public."rpg_pets" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_pets_backup" enable row level security;
drop policy if exists "rpg_pets_backup_all" on public."rpg_pets_backup";
drop policy if exists "rpg_pets_backup_sel" on public."rpg_pets_backup";
drop policy if exists "rpg_pets_backup_ins" on public."rpg_pets_backup";
drop policy if exists "rpg_pets_backup_upd" on public."rpg_pets_backup";
drop policy if exists "rpg_pets_backup_del" on public."rpg_pets_backup";
create policy "rpg_pets_backup_sel" on public."rpg_pets_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_pets_backup_ins" on public."rpg_pets_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_pets_backup_upd" on public."rpg_pets_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_pets_backup_del" on public."rpg_pets_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_profissoes" enable row level security;
drop policy if exists "rpg_profissoes_all" on public."rpg_profissoes";
drop policy if exists "rpg_profissoes_sel" on public."rpg_profissoes";
drop policy if exists "rpg_profissoes_ins" on public."rpg_profissoes";
drop policy if exists "rpg_profissoes_upd" on public."rpg_profissoes";
drop policy if exists "rpg_profissoes_del" on public."rpg_profissoes";
create policy "rpg_profissoes_sel" on public."rpg_profissoes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_profissoes_ins" on public."rpg_profissoes" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_profissoes_upd" on public."rpg_profissoes" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_profissoes_del" on public."rpg_profissoes" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_profissoes_backup" enable row level security;
drop policy if exists "rpg_profissoes_backup_all" on public."rpg_profissoes_backup";
drop policy if exists "rpg_profissoes_backup_sel" on public."rpg_profissoes_backup";
drop policy if exists "rpg_profissoes_backup_ins" on public."rpg_profissoes_backup";
drop policy if exists "rpg_profissoes_backup_upd" on public."rpg_profissoes_backup";
drop policy if exists "rpg_profissoes_backup_del" on public."rpg_profissoes_backup";
create policy "rpg_profissoes_backup_sel" on public."rpg_profissoes_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_profissoes_backup_ins" on public."rpg_profissoes_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_profissoes_backup_upd" on public."rpg_profissoes_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_profissoes_backup_del" on public."rpg_profissoes_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_puzzles" enable row level security;
drop policy if exists "rpg_puzzles_all" on public."rpg_puzzles";
drop policy if exists "rpg_puzzles_sel" on public."rpg_puzzles";
drop policy if exists "rpg_puzzles_ins" on public."rpg_puzzles";
drop policy if exists "rpg_puzzles_upd" on public."rpg_puzzles";
drop policy if exists "rpg_puzzles_del" on public."rpg_puzzles";
create policy "rpg_puzzles_sel" on public."rpg_puzzles" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_puzzles_ins" on public."rpg_puzzles" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_puzzles_upd" on public."rpg_puzzles" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_puzzles_del" on public."rpg_puzzles" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_racas" enable row level security;
drop policy if exists "rpg_racas_all" on public."rpg_racas";
drop policy if exists "rpg_racas_sel" on public."rpg_racas";
drop policy if exists "rpg_racas_ins" on public."rpg_racas";
drop policy if exists "rpg_racas_upd" on public."rpg_racas";
drop policy if exists "rpg_racas_del" on public."rpg_racas";
create policy "rpg_racas_sel" on public."rpg_racas" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_racas_ins" on public."rpg_racas" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_racas_upd" on public."rpg_racas" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_racas_del" on public."rpg_racas" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_racas_backup" enable row level security;
drop policy if exists "rpg_racas_backup_all" on public."rpg_racas_backup";
drop policy if exists "rpg_racas_backup_sel" on public."rpg_racas_backup";
drop policy if exists "rpg_racas_backup_ins" on public."rpg_racas_backup";
drop policy if exists "rpg_racas_backup_upd" on public."rpg_racas_backup";
drop policy if exists "rpg_racas_backup_del" on public."rpg_racas_backup";
create policy "rpg_racas_backup_sel" on public."rpg_racas_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_racas_backup_ins" on public."rpg_racas_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_racas_backup_upd" on public."rpg_racas_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_racas_backup_del" on public."rpg_racas_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_racasmonstros" enable row level security;
drop policy if exists "rpg_racasmonstros_all" on public."rpg_racasmonstros";
drop policy if exists "rpg_racasmonstros_sel" on public."rpg_racasmonstros";
drop policy if exists "rpg_racasmonstros_ins" on public."rpg_racasmonstros";
drop policy if exists "rpg_racasmonstros_upd" on public."rpg_racasmonstros";
drop policy if exists "rpg_racasmonstros_del" on public."rpg_racasmonstros";
create policy "rpg_racasmonstros_sel" on public."rpg_racasmonstros" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_racasmonstros_ins" on public."rpg_racasmonstros" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_racasmonstros_upd" on public."rpg_racasmonstros" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_racasmonstros_del" on public."rpg_racasmonstros" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_racasmonstros_backup" enable row level security;
drop policy if exists "rpg_racasmonstros_backup_all" on public."rpg_racasmonstros_backup";
drop policy if exists "rpg_racasmonstros_backup_sel" on public."rpg_racasmonstros_backup";
drop policy if exists "rpg_racasmonstros_backup_ins" on public."rpg_racasmonstros_backup";
drop policy if exists "rpg_racasmonstros_backup_upd" on public."rpg_racasmonstros_backup";
drop policy if exists "rpg_racasmonstros_backup_del" on public."rpg_racasmonstros_backup";
create policy "rpg_racasmonstros_backup_sel" on public."rpg_racasmonstros_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_racasmonstros_backup_ins" on public."rpg_racasmonstros_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_racasmonstros_backup_upd" on public."rpg_racasmonstros_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_racasmonstros_backup_del" on public."rpg_racasmonstros_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_raridadesitens" enable row level security;
drop policy if exists "rpg_raridadesitens_all" on public."rpg_raridadesitens";
drop policy if exists "rpg_raridadesitens_sel" on public."rpg_raridadesitens";
drop policy if exists "rpg_raridadesitens_ins" on public."rpg_raridadesitens";
drop policy if exists "rpg_raridadesitens_upd" on public."rpg_raridadesitens";
drop policy if exists "rpg_raridadesitens_del" on public."rpg_raridadesitens";
create policy "rpg_raridadesitens_sel" on public."rpg_raridadesitens" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_raridadesitens_ins" on public."rpg_raridadesitens" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_raridadesitens_upd" on public."rpg_raridadesitens" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_raridadesitens_del" on public."rpg_raridadesitens" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_route_types" enable row level security;
drop policy if exists "rpg_route_types_all" on public."rpg_route_types";
drop policy if exists "rpg_route_types_sel" on public."rpg_route_types";
drop policy if exists "rpg_route_types_ins" on public."rpg_route_types";
drop policy if exists "rpg_route_types_upd" on public."rpg_route_types";
drop policy if exists "rpg_route_types_del" on public."rpg_route_types";
create policy "rpg_route_types_sel" on public."rpg_route_types" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_route_types_ins" on public."rpg_route_types" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_route_types_upd" on public."rpg_route_types" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_route_types_del" on public."rpg_route_types" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_routes" enable row level security;
drop policy if exists "rpg_routes_all" on public."rpg_routes";
drop policy if exists "rpg_routes_sel" on public."rpg_routes";
drop policy if exists "rpg_routes_ins" on public."rpg_routes";
drop policy if exists "rpg_routes_upd" on public."rpg_routes";
drop policy if exists "rpg_routes_del" on public."rpg_routes";
create policy "rpg_routes_sel" on public."rpg_routes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_routes_ins" on public."rpg_routes" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_routes_upd" on public."rpg_routes" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_routes_del" on public."rpg_routes" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_seasons" enable row level security;
drop policy if exists "rpg_seasons_all" on public."rpg_seasons";
drop policy if exists "rpg_seasons_sel" on public."rpg_seasons";
drop policy if exists "rpg_seasons_ins" on public."rpg_seasons";
drop policy if exists "rpg_seasons_upd" on public."rpg_seasons";
drop policy if exists "rpg_seasons_del" on public."rpg_seasons";
create policy "rpg_seasons_sel" on public."rpg_seasons" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_seasons_ins" on public."rpg_seasons" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_seasons_upd" on public."rpg_seasons" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_seasons_del" on public."rpg_seasons" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_sessions" enable row level security;
drop policy if exists "rpg_sessions_all" on public."rpg_sessions";
drop policy if exists "rpg_sessions_sel" on public."rpg_sessions";
drop policy if exists "rpg_sessions_ins" on public."rpg_sessions";
drop policy if exists "rpg_sessions_upd" on public."rpg_sessions";
drop policy if exists "rpg_sessions_del" on public."rpg_sessions";
create policy "rpg_sessions_sel" on public."rpg_sessions" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_sessions_ins" on public."rpg_sessions" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_sessions_upd" on public."rpg_sessions" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_sessions_del" on public."rpg_sessions" for delete to anon, authenticated using (data->>'ownerUid' = (select public.app_uid()) or (select public.is_mestre()));

alter table public."rpg_sessions_chat_log" enable row level security;
drop policy if exists "rpg_sessions_chat_log_all" on public."rpg_sessions_chat_log";
drop policy if exists "rpg_sessions_chat_log_sel" on public."rpg_sessions_chat_log";
drop policy if exists "rpg_sessions_chat_log_ins" on public."rpg_sessions_chat_log";
drop policy if exists "rpg_sessions_chat_log_upd" on public."rpg_sessions_chat_log";
drop policy if exists "rpg_sessions_chat_log_del" on public."rpg_sessions_chat_log";
create policy "rpg_sessions_chat_log_sel" on public."rpg_sessions_chat_log" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_sessions_chat_log_ins" on public."rpg_sessions_chat_log" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_sessions_chat_log_upd" on public."rpg_sessions_chat_log" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_sessions_chat_log_del" on public."rpg_sessions_chat_log" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_sessoes" enable row level security;
drop policy if exists "rpg_sessoes_all" on public."rpg_sessoes";
drop policy if exists "rpg_sessoes_sel" on public."rpg_sessoes";
drop policy if exists "rpg_sessoes_ins" on public."rpg_sessoes";
drop policy if exists "rpg_sessoes_upd" on public."rpg_sessoes";
drop policy if exists "rpg_sessoes_del" on public."rpg_sessoes";
create policy "rpg_sessoes_sel" on public."rpg_sessoes" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_sessoes_ins" on public."rpg_sessoes" for insert to anon, authenticated with check ((select public.is_authenticated()));
create policy "rpg_sessoes_upd" on public."rpg_sessoes" for update to anon, authenticated using ((select public.is_authenticated())) with check ((select public.is_authenticated()));
create policy "rpg_sessoes_del" on public."rpg_sessoes" for delete to anon, authenticated using (data->>'ownerUid' = (select public.app_uid()) or (select public.is_admin()));

alter table public."rpg_shop_tiers" enable row level security;
drop policy if exists "rpg_shop_tiers_all" on public."rpg_shop_tiers";
drop policy if exists "rpg_shop_tiers_sel" on public."rpg_shop_tiers";
drop policy if exists "rpg_shop_tiers_ins" on public."rpg_shop_tiers";
drop policy if exists "rpg_shop_tiers_upd" on public."rpg_shop_tiers";
drop policy if exists "rpg_shop_tiers_del" on public."rpg_shop_tiers";
create policy "rpg_shop_tiers_sel" on public."rpg_shop_tiers" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_shop_tiers_ins" on public."rpg_shop_tiers" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_shop_tiers_upd" on public."rpg_shop_tiers" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_shop_tiers_del" on public."rpg_shop_tiers" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_shop_types" enable row level security;
drop policy if exists "rpg_shop_types_all" on public."rpg_shop_types";
drop policy if exists "rpg_shop_types_sel" on public."rpg_shop_types";
drop policy if exists "rpg_shop_types_ins" on public."rpg_shop_types";
drop policy if exists "rpg_shop_types_upd" on public."rpg_shop_types";
drop policy if exists "rpg_shop_types_del" on public."rpg_shop_types";
create policy "rpg_shop_types_sel" on public."rpg_shop_types" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_shop_types_ins" on public."rpg_shop_types" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_shop_types_upd" on public."rpg_shop_types" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_shop_types_del" on public."rpg_shop_types" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_subclasses" enable row level security;
drop policy if exists "rpg_subclasses_all" on public."rpg_subclasses";
drop policy if exists "rpg_subclasses_sel" on public."rpg_subclasses";
drop policy if exists "rpg_subclasses_ins" on public."rpg_subclasses";
drop policy if exists "rpg_subclasses_upd" on public."rpg_subclasses";
drop policy if exists "rpg_subclasses_del" on public."rpg_subclasses";
create policy "rpg_subclasses_sel" on public."rpg_subclasses" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_subclasses_ins" on public."rpg_subclasses" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_subclasses_upd" on public."rpg_subclasses" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_subclasses_del" on public."rpg_subclasses" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_subclasses_backup" enable row level security;
drop policy if exists "rpg_subclasses_backup_all" on public."rpg_subclasses_backup";
drop policy if exists "rpg_subclasses_backup_sel" on public."rpg_subclasses_backup";
drop policy if exists "rpg_subclasses_backup_ins" on public."rpg_subclasses_backup";
drop policy if exists "rpg_subclasses_backup_upd" on public."rpg_subclasses_backup";
drop policy if exists "rpg_subclasses_backup_del" on public."rpg_subclasses_backup";
create policy "rpg_subclasses_backup_sel" on public."rpg_subclasses_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_subclasses_backup_ins" on public."rpg_subclasses_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_subclasses_backup_upd" on public."rpg_subclasses_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_subclasses_backup_del" on public."rpg_subclasses_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_tabelaxpespirito" enable row level security;
drop policy if exists "rpg_tabelaxpespirito_all" on public."rpg_tabelaxpespirito";
drop policy if exists "rpg_tabelaxpespirito_sel" on public."rpg_tabelaxpespirito";
drop policy if exists "rpg_tabelaxpespirito_ins" on public."rpg_tabelaxpespirito";
drop policy if exists "rpg_tabelaxpespirito_upd" on public."rpg_tabelaxpespirito";
drop policy if exists "rpg_tabelaxpespirito_del" on public."rpg_tabelaxpespirito";
create policy "rpg_tabelaxpespirito_sel" on public."rpg_tabelaxpespirito" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_tabelaxpespirito_ins" on public."rpg_tabelaxpespirito" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_tabelaxpespirito_upd" on public."rpg_tabelaxpespirito" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_tabelaxpespirito_del" on public."rpg_tabelaxpespirito" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_tabelaxppet" enable row level security;
drop policy if exists "rpg_tabelaxppet_all" on public."rpg_tabelaxppet";
drop policy if exists "rpg_tabelaxppet_sel" on public."rpg_tabelaxppet";
drop policy if exists "rpg_tabelaxppet_ins" on public."rpg_tabelaxppet";
drop policy if exists "rpg_tabelaxppet_upd" on public."rpg_tabelaxppet";
drop policy if exists "rpg_tabelaxppet_del" on public."rpg_tabelaxppet";
create policy "rpg_tabelaxppet_sel" on public."rpg_tabelaxppet" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_tabelaxppet_ins" on public."rpg_tabelaxppet" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_tabelaxppet_upd" on public."rpg_tabelaxppet" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_tabelaxppet_del" on public."rpg_tabelaxppet" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_terrenosbonus" enable row level security;
drop policy if exists "rpg_terrenosbonus_all" on public."rpg_terrenosbonus";
drop policy if exists "rpg_terrenosbonus_sel" on public."rpg_terrenosbonus";
drop policy if exists "rpg_terrenosbonus_ins" on public."rpg_terrenosbonus";
drop policy if exists "rpg_terrenosbonus_upd" on public."rpg_terrenosbonus";
drop policy if exists "rpg_terrenosbonus_del" on public."rpg_terrenosbonus";
create policy "rpg_terrenosbonus_sel" on public."rpg_terrenosbonus" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_terrenosbonus_ins" on public."rpg_terrenosbonus" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "rpg_terrenosbonus_upd" on public."rpg_terrenosbonus" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "rpg_terrenosbonus_del" on public."rpg_terrenosbonus" for delete to anon, authenticated using ((select public.is_mestre()));

alter table public."rpg_terrenosbonus_backup" enable row level security;
drop policy if exists "rpg_terrenosbonus_backup_all" on public."rpg_terrenosbonus_backup";
drop policy if exists "rpg_terrenosbonus_backup_sel" on public."rpg_terrenosbonus_backup";
drop policy if exists "rpg_terrenosbonus_backup_ins" on public."rpg_terrenosbonus_backup";
drop policy if exists "rpg_terrenosbonus_backup_upd" on public."rpg_terrenosbonus_backup";
drop policy if exists "rpg_terrenosbonus_backup_del" on public."rpg_terrenosbonus_backup";
create policy "rpg_terrenosbonus_backup_sel" on public."rpg_terrenosbonus_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_terrenosbonus_backup_ins" on public."rpg_terrenosbonus_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_terrenosbonus_backup_upd" on public."rpg_terrenosbonus_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_terrenosbonus_backup_del" on public."rpg_terrenosbonus_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_tipos" enable row level security;
drop policy if exists "rpg_tipos_all" on public."rpg_tipos";
drop policy if exists "rpg_tipos_sel" on public."rpg_tipos";
drop policy if exists "rpg_tipos_ins" on public."rpg_tipos";
drop policy if exists "rpg_tipos_upd" on public."rpg_tipos";
drop policy if exists "rpg_tipos_del" on public."rpg_tipos";
create policy "rpg_tipos_sel" on public."rpg_tipos" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_tipos_ins" on public."rpg_tipos" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_tipos_upd" on public."rpg_tipos" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_tipos_del" on public."rpg_tipos" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_tipositensmochila" enable row level security;
drop policy if exists "rpg_tipositensmochila_all" on public."rpg_tipositensmochila";
drop policy if exists "rpg_tipositensmochila_sel" on public."rpg_tipositensmochila";
drop policy if exists "rpg_tipositensmochila_ins" on public."rpg_tipositensmochila";
drop policy if exists "rpg_tipositensmochila_upd" on public."rpg_tipositensmochila";
drop policy if exists "rpg_tipositensmochila_del" on public."rpg_tipositensmochila";
create policy "rpg_tipositensmochila_sel" on public."rpg_tipositensmochila" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_tipositensmochila_ins" on public."rpg_tipositensmochila" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_tipositensmochila_upd" on public."rpg_tipositensmochila" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_tipositensmochila_del" on public."rpg_tipositensmochila" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_tipositensmochila_backup" enable row level security;
drop policy if exists "rpg_tipositensmochila_backup_all" on public."rpg_tipositensmochila_backup";
drop policy if exists "rpg_tipositensmochila_backup_sel" on public."rpg_tipositensmochila_backup";
drop policy if exists "rpg_tipositensmochila_backup_ins" on public."rpg_tipositensmochila_backup";
drop policy if exists "rpg_tipositensmochila_backup_upd" on public."rpg_tipositensmochila_backup";
drop policy if exists "rpg_tipositensmochila_backup_del" on public."rpg_tipositensmochila_backup";
create policy "rpg_tipositensmochila_backup_sel" on public."rpg_tipositensmochila_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_tipositensmochila_backup_ins" on public."rpg_tipositensmochila_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_tipositensmochila_backup_upd" on public."rpg_tipositensmochila_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_tipositensmochila_backup_del" on public."rpg_tipositensmochila_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_users" enable row level security;
drop policy if exists "rpg_users_all" on public."rpg_users";
drop policy if exists "rpg_users_sel" on public."rpg_users";
drop policy if exists "rpg_users_ins" on public."rpg_users";
drop policy if exists "rpg_users_upd" on public."rpg_users";
drop policy if exists "rpg_users_del" on public."rpg_users";
create policy "rpg_users_sel" on public."rpg_users" for select to anon, authenticated using (id = (select public.app_uid()) or (select public.is_admin()));
create policy "rpg_users_ins" on public."rpg_users" for insert to anon, authenticated with check (id = (select public.app_uid()) or (select public.is_admin()));
create policy "rpg_users_upd" on public."rpg_users" for update to anon, authenticated using (id = (select public.app_uid()) or (select public.is_admin())) with check (id = (select public.app_uid()) or (select public.is_admin()));
create policy "rpg_users_del" on public."rpg_users" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_users_backup" enable row level security;
drop policy if exists "rpg_users_backup_all" on public."rpg_users_backup";
drop policy if exists "rpg_users_backup_sel" on public."rpg_users_backup";
drop policy if exists "rpg_users_backup_ins" on public."rpg_users_backup";
drop policy if exists "rpg_users_backup_upd" on public."rpg_users_backup";
drop policy if exists "rpg_users_backup_del" on public."rpg_users_backup";
create policy "rpg_users_backup_sel" on public."rpg_users_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_users_backup_ins" on public."rpg_users_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_users_backup_upd" on public."rpg_users_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_users_backup_del" on public."rpg_users_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_vantagenshabilidadesnaturais" enable row level security;
drop policy if exists "rpg_vantagenshabilidadesnaturais_all" on public."rpg_vantagenshabilidadesnaturais";
drop policy if exists "rpg_vantagenshabilidadesnaturais_sel" on public."rpg_vantagenshabilidadesnaturais";
drop policy if exists "rpg_vantagenshabilidadesnaturais_ins" on public."rpg_vantagenshabilidadesnaturais";
drop policy if exists "rpg_vantagenshabilidadesnaturais_upd" on public."rpg_vantagenshabilidadesnaturais";
drop policy if exists "rpg_vantagenshabilidadesnaturais_del" on public."rpg_vantagenshabilidadesnaturais";
create policy "rpg_vantagenshabilidadesnaturais_sel" on public."rpg_vantagenshabilidadesnaturais" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_vantagenshabilidadesnaturais_ins" on public."rpg_vantagenshabilidadesnaturais" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_vantagenshabilidadesnaturais_upd" on public."rpg_vantagenshabilidadesnaturais" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_vantagenshabilidadesnaturais_del" on public."rpg_vantagenshabilidadesnaturais" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_vantagenshabilidadesnaturais_backup" enable row level security;
drop policy if exists "rpg_vantagenshabilidadesnaturais_backup_all" on public."rpg_vantagenshabilidadesnaturais_backup";
drop policy if exists "rpg_vantagenshabilidadesnaturais_backup_sel" on public."rpg_vantagenshabilidadesnaturais_backup";
drop policy if exists "rpg_vantagenshabilidadesnaturais_backup_ins" on public."rpg_vantagenshabilidadesnaturais_backup";
drop policy if exists "rpg_vantagenshabilidadesnaturais_backup_upd" on public."rpg_vantagenshabilidadesnaturais_backup";
drop policy if exists "rpg_vantagenshabilidadesnaturais_backup_del" on public."rpg_vantagenshabilidadesnaturais_backup";
create policy "rpg_vantagenshabilidadesnaturais_backup_sel" on public."rpg_vantagenshabilidadesnaturais_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_vantagenshabilidadesnaturais_backup_ins" on public."rpg_vantagenshabilidadesnaturais_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_vantagenshabilidadesnaturais_backup_upd" on public."rpg_vantagenshabilidadesnaturais_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_vantagenshabilidadesnaturais_backup_del" on public."rpg_vantagenshabilidadesnaturais_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_world_state" enable row level security;
drop policy if exists "rpg_world_state_all" on public."rpg_world_state";
drop policy if exists "rpg_world_state_sel" on public."rpg_world_state";
drop policy if exists "rpg_world_state_ins" on public."rpg_world_state";
drop policy if exists "rpg_world_state_upd" on public."rpg_world_state";
drop policy if exists "rpg_world_state_del" on public."rpg_world_state";
create policy "rpg_world_state_sel" on public."rpg_world_state" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "rpg_world_state_ins" on public."rpg_world_state" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_world_state_upd" on public."rpg_world_state" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_world_state_del" on public."rpg_world_state" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."rpg_world_state_backup" enable row level security;
drop policy if exists "rpg_world_state_backup_all" on public."rpg_world_state_backup";
drop policy if exists "rpg_world_state_backup_sel" on public."rpg_world_state_backup";
drop policy if exists "rpg_world_state_backup_ins" on public."rpg_world_state_backup";
drop policy if exists "rpg_world_state_backup_upd" on public."rpg_world_state_backup";
drop policy if exists "rpg_world_state_backup_del" on public."rpg_world_state_backup";
create policy "rpg_world_state_backup_sel" on public."rpg_world_state_backup" for select to anon, authenticated using ((select public.is_admin()));
create policy "rpg_world_state_backup_ins" on public."rpg_world_state_backup" for insert to anon, authenticated with check ((select public.is_admin()));
create policy "rpg_world_state_backup_upd" on public."rpg_world_state_backup" for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "rpg_world_state_backup_del" on public."rpg_world_state_backup" for delete to anon, authenticated using ((select public.is_admin()));

alter table public."setsespeciais" enable row level security;
drop policy if exists "setsespeciais_all" on public."setsespeciais";
drop policy if exists "setsespeciais_sel" on public."setsespeciais";
drop policy if exists "setsespeciais_ins" on public."setsespeciais";
drop policy if exists "setsespeciais_upd" on public."setsespeciais";
drop policy if exists "setsespeciais_del" on public."setsespeciais";
create policy "setsespeciais_sel" on public."setsespeciais" for select to anon, authenticated using ((select public.is_authenticated()));
create policy "setsespeciais_ins" on public."setsespeciais" for insert to anon, authenticated with check ((select public.is_mestre()));
create policy "setsespeciais_upd" on public."setsespeciais" for update to anon, authenticated using ((select public.is_mestre())) with check ((select public.is_mestre()));
create policy "setsespeciais_del" on public."setsespeciais" for delete to anon, authenticated using ((select public.is_mestre()));

-- Realtime para todas as tabelas públicas (onSnapshot da camada compat). Idempotente.
do $$
declare t record;
begin
  for t in
    select c.table_name from information_schema.tables c
     where c.table_schema = 'public' and c.table_type = 'BASE TABLE'
       and not exists (select 1 from pg_publication_tables p
                        where p.pubname = 'supabase_realtime' and p.schemaname = 'public' and p.tablename = c.table_name)
  loop
    execute format('alter publication supabase_realtime add table public.%I', t.table_name);
  end loop;
end $$;

notify pgrst, 'reload schema';
