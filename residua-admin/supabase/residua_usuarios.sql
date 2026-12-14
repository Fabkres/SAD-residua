-- =====================================================================
-- residua · usuários, tipos de acesso e permissões (Supabase)
-- Rode DEPOIS do residua_schema.sql: SQL Editor → New query → colar → Run.
--
-- Login (e-mail e senha) fica no Supabase Auth (menu Authentication).
-- As senhas NÃO ficam nas nossas tabelas: o Supabase guarda criptografadas.
-- Aqui criamos o PERFIL de cada usuário, com o tipo de acesso:
--   admin   → tudo, inclusive mudar o tipo dos outros usuários
--   gestor  → painel do administrador: vê e decide sobre todos os dados
--   coletor → app do tablet: vê a rota e só os próprios registros e pontos
-- =====================================================================

drop table if exists perfis cascade;
drop type if exists tipo_usuario cascade;

create type tipo_usuario as enum ('admin', 'gestor', 'coletor');

create table perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  tipo        tipo_usuario not null default 'coletor',
  -- Só para coletores: o ID usado no app (ex.: COL-1042). O nome da pessoa não é guardado aqui.
  coletor_id  text unique references coletores(id),
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now(),
  check (tipo <> 'coletor' or coletor_id is not null or ativo = false)
);
comment on table perfis is 'Tipo de acesso de cada usuário do Supabase Auth.';

-- Funções de apoio usadas nas regras de acesso
-- (security definer: leem a tabela perfis sem cair nas próprias regras e entrar em laço)
create or replace function public.meu_tipo() returns tipo_usuario
language sql stable security definer set search_path = public as $$
  select tipo from perfis where id = auth.uid() and ativo
$$;

create or replace function public.meu_coletor_id() returns text
language sql stable security definer set search_path = public as $$
  select coletor_id from perfis where id = auth.uid() and ativo
$$;

create or replace function public.e_gestor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_tipo() in ('admin', 'gestor'), false)
$$;

-- Todo usuário novo do Authentication ganha um perfil de coletor inativo.
-- O administrador ativa e define o tipo depois (Table Editor → perfis).
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfis (id, tipo, ativo) values (new.id, 'coletor', false)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------- regras de acesso (RLS)
alter table perfis enable row level security;

-- Perfis: cada um vê o seu; gestor e admin veem todos; só admin muda o tipo
create policy "ver o próprio perfil" on perfis for select to authenticated
  using (id = auth.uid() or public.e_gestor());
create policy "admin altera perfis" on perfis for update to authenticated
  using (public.meu_tipo() = 'admin') with check (public.meu_tipo() = 'admin');

-- Cadastros e previsão: qualquer usuário ativo lê (o tablet precisa da rota e das lixeiras)
create policy "usuários leem bairros"   on bairros   for select to authenticated using (public.meu_tipo() is not null);
create policy "usuários leem lixeiras"  on lixeiras  for select to authenticated using (public.meu_tipo() is not null);
create policy "usuários leem caminhões" on caminhoes for select to authenticated using (public.meu_tipo() is not null);
create policy "usuários leem planos"    on planos    for select to authenticated using (public.meu_tipo() is not null);
create policy "usuários leem rotas"     on rotas     for select to authenticated using (public.meu_tipo() is not null);
create policy "usuários leem paradas"   on paradas   for select to authenticated using (public.meu_tipo() is not null);
create policy "usuários leem bonificações" on bonificacoes for select to authenticated using (public.meu_tipo() is not null);

-- Dados de gestão: só gestor e admin leem e alteram
create policy "gestor: pesagens"  on pesagens  for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: eventos"   on eventos   for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: feriados"  on feriados  for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: previsões" on previsoes for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: coletores" on coletores for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: planos"    on planos    for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: rotas"     on rotas     for all to authenticated using (public.e_gestor()) with check (public.e_gestor());
create policy "gestor: paradas"   on paradas   for all to authenticated using (public.e_gestor()) with check (public.e_gestor());

-- Registros de campo: o coletor só envia e vê os próprios; o gestor vê todos
create policy "coletor envia registro" on registros_campo for insert to authenticated
  with check (coletor_id = public.meu_coletor_id());
create policy "ver registros" on registros_campo for select to authenticated
  using (public.e_gestor() or coletor_id = public.meu_coletor_id());

-- Resgates de bonificação: o coletor pede e acompanha os seus; o gestor decide
create policy "coletor pede resgate" on resgates for insert to authenticated
  with check (coletor_id = public.meu_coletor_id() and status = 'pendente');
create policy "ver resgates" on resgates for select to authenticated
  using (public.e_gestor() or coletor_id = public.meu_coletor_id());
create policy "gestor decide resgate" on resgates for update to authenticated
  using (public.e_gestor()) with check (public.e_gestor());

-- =====================================================================
-- COMO CRIAR OS USUÁRIOS (depois de rodar este script)
-- 1. Authentication → Users → Add user → Create new user.
--    Informe e-mail e senha e marque "Auto Confirm User".
--    Para coletor, pode usar um e-mail sem nome, ex.: col-1042@residua.app
-- 2. Table Editor → perfis: o usuário aparece com tipo 'coletor' e ativo = false.
--    Mude o tipo (admin, gestor ou coletor), marque ativo = true e,
--    se for coletor, preencha coletor_id (ex.: COL-1042).
-- Ou, pelo SQL Editor (troque o e-mail):
--   update perfis set tipo = 'admin', ativo = true
--   where id = (select id from auth.users where email = 'seu-email@exemplo.com');
-- =====================================================================
