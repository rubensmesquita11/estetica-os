-- ═══════════════════════════════════════════════════════════════
-- PROSPECTA — SDR de IA no WhatsApp · Schema completo (multi-tenant)
-- Cole no Supabase → SQL Editor → New Query → Run.
-- Regra de ouro: TODA tabela de negócio tem organization_id + RLS.
-- ═══════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── EMPRESAS (cada cliente do SaaS = 1 tenant) ────────────────
create table if not exists organizations (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  site        text,
  plano       text default 'trial' check (plano in ('trial','starter','pro','scale')),
  created_at  timestamptz default now()
);

-- ─── USUÁRIOS (ligados ao Supabase Auth) ───────────────────────
create table if not exists profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references organizations(id) on delete cascade,
  nome            text,
  email           text,
  cargo           text default 'vendedor' check (cargo in ('admin','vendedor')),
  created_at      timestamptz default now()
);

-- ─── CONFIGURAÇÃO DO AGENTE SDR (1 por empresa) ────────────────
-- É o "playbook" que vira o prompt da IA.
create table if not exists agents (
  id                      uuid primary key default gen_random_uuid(),
  organization_id         uuid not null unique references organizations(id) on delete cascade,
  nome_agente             text not null default 'Ana',
  descricao_empresa       text,          -- quem é a empresa, diferenciais, prova social
  oferta                  text,          -- o que vende, preços/faixas, condições
  publico_ideal           text,          -- ICP: quem é o cliente ideal
  perguntas_qualificacao  text,          -- o que a IA precisa descobrir (BANT, dor, prazo...)
  criterios_desqualificacao text,        -- quando NÃO é cliente
  objecoes                text,          -- FAQ e respostas para objeções comuns
  tom                     text default 'consultivo, simpático e direto',
  objetivo                text default 'agendar_reuniao'
                          check (objetivo in ('agendar_reuniao','enviar_link','transferir_vendedor')),
  link_cta                text,          -- link de agenda (Calendly/Google) ou de compra
  horario_atendimento     text default 'Seg a Sex, 9h às 18h',
  followup_dias           int[] default '{1,3,7}',  -- cadência de follow-up em dias
  ativo                   boolean default true,
  updated_at              timestamptz default now()
);

-- ─── CONEXÃO WHATSAPP (Evolution API) ──────────────────────────
create table if not exists whatsapp_connections (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references organizations(id) on delete cascade,
  provider        text default 'evolution' check (provider in ('evolution')),
  api_url         text,
  api_key         text,
  instance        text,
  webhook_token   text not null unique default encode(gen_random_bytes(18), 'hex'),
  created_at      timestamptz default now()
);

-- ─── LEADS ─────────────────────────────────────────────────────
create table if not exists leads (
  id                   uuid primary key default gen_random_uuid(),
  organization_id      uuid not null references organizations(id) on delete cascade,
  nome                 text,
  telefone             text not null,          -- só dígitos, com DDI (5511999999999)
  email                text,
  empresa              text,
  cargo                text,
  origem               text default 'manual',  -- whatsapp_inbound, importacao, manual, site...
  status               text default 'novo' check (status in
                       ('novo','em_conversa','qualificado','reuniao_agendada','ganho','perdido','desqualificado')),
  score                int default 0 check (score between 0 and 100),
  temperatura          text default 'frio' check (temperatura in ('frio','morno','quente')),
  resumo               text,                   -- resumo da IA sobre o lead
  ia_ativa             boolean default true,   -- false = humano assumiu a conversa
  followups_enviados   int default 0,
  proximo_followup_at  timestamptz,
  ultima_interacao_at  timestamptz,
  ultima_resposta_lead_at timestamptz,
  created_at           timestamptz default now(),
  unique (organization_id, telefone)
);
create index if not exists leads_followup_idx on leads (proximo_followup_at) where proximo_followup_at is not null;

-- ─── MENSAGENS ─────────────────────────────────────────────────
create table if not exists messages (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id         uuid not null references leads(id) on delete cascade,
  direcao         text not null check (direcao in ('in','out')),
  autor           text not null check (autor in ('lead','ia','humano')),
  conteudo        text not null,
  whatsapp_id     text,
  created_at      timestamptz default now()
);
create index if not exists messages_lead_idx on messages (lead_id, created_at);
create index if not exists messages_wa_idx on messages (whatsapp_id);

-- ─── REUNIÕES AGENDADAS PELA IA ────────────────────────────────
create table if not exists meetings (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id         uuid not null references leads(id) on delete cascade,
  inicio          timestamptz,
  notas           text,
  status          text default 'agendada' check (status in ('agendada','realizada','no_show','cancelada')),
  created_at      timestamptz default now()
);

-- ═══ RLS ═══════════════════════════════════════════════════════
create or replace function auth_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from profiles where id = auth.uid()
$$;

alter table organizations        enable row level security;
alter table profiles             enable row level security;
alter table agents               enable row level security;
alter table whatsapp_connections enable row level security;
alter table leads                enable row level security;
alter table messages             enable row level security;
alter table meetings             enable row level security;

drop policy if exists org_select on organizations;
create policy org_select on organizations for select using (id = auth_org_id());
drop policy if exists org_update on organizations;
create policy org_update on organizations for update using (id = auth_org_id());

drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select
  using (id = auth.uid() or organization_id = auth_org_id());

-- Tabelas de negócio: acesso total dentro da própria empresa.
do $$
declare t text;
begin
  foreach t in array array['agents','whatsapp_connections','leads','messages','meetings'] loop
    execute format('drop policy if exists tenant_all on %I', t);
    execute format(
      'create policy tenant_all on %I for all using (organization_id = auth_org_id()) with check (organization_id = auth_org_id())',
      t);
  end loop;
end $$;
