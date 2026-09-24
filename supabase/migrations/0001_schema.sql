-- Preceptor — schema principal
-- Conteúdo processado por IA fica em `documents` (chave = sha256 do arquivo) e é
-- reaproveitado por qualquer `materials` que aponte para ele. Um arquivo nunca é
-- processado duas vezes.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- perfis
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  university text,
  semester int check (semester between 1 and 12),
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_interval text check (plan_interval in ('month', 'year')),
  pro_until timestamptz,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  streak int not null default 0,
  best_streak int not null default 0,
  last_active_date date,
  xp int not null default 0,
  consent_at timestamptz,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- turmas
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  university text,
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index on public.class_members (user_id);

-- ---------------------------------------------------------------- matérias
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  class_id uuid references public.classes (id) on delete set null,
  name text not null,
  professor text,
  exam_date date,
  created_at timestamptz not null default now()
);
create index on public.subjects (owner_id);
create index on public.subjects (class_id);

-- ---------------------------------------------------------------- documentos processados
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  sha256 text not null unique,
  file_name text not null,
  mime text not null,
  kind text not null default 'slides' check (kind in ('slides', 'past_exam')),
  storage_path text not null,
  page_count int,
  status text not null default 'pending'
    check (status in ('pending', 'extracting', 'generating', 'ready', 'error')),
  progress int not null default 0 check (progress between 0 and 100),
  stage text,
  error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete cascade,
  class_id uuid references public.classes (id) on delete set null,
  title text not null,
  kind text not null default 'slides' check (kind in ('slides', 'past_exam')),
  created_at timestamptz not null default now(),
  unique (subject_id, document_id)
);
create index on public.materials (document_id);
create index on public.materials (uploaded_by);
create index on public.materials (class_id);

create table public.document_chunks (
  id bigserial primary key,
  document_id uuid not null references public.documents (id) on delete cascade,
  page int not null,
  content text not null,
  from_image boolean not null default false,
  tsv tsvector generated always as (to_tsvector('portuguese', content)) stored,
  unique (document_id, page)
);
create index document_chunks_tsv_idx on public.document_chunks using gin (tsv);

create table public.summaries (
  document_id uuid primary key references public.documents (id) on delete cascade,
  content jsonb not null,
  created_at timestamptz not null default now()
);

create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  front text not null,
  back text not null,
  topic text not null,
  source_page int,
  source_ref text,
  created_at timestamptz not null default now()
);
create index on public.flashcards (document_id);

create table public.flashcard_reviews (
  user_id uuid not null references public.profiles (id) on delete cascade,
  flashcard_id uuid not null references public.flashcards (id) on delete cascade,
  ease real not null default 2.5,
  interval_days int not null default 0,
  repetitions int not null default 0,
  lapses int not null default 0,
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  primary key (user_id, flashcard_id)
);
create index on public.flashcard_reviews (user_id, due_at);

-- ---------------------------------------------------------------- questões e provas
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete cascade,
  origin text not null check (origin in ('generated', 'past_exam', 'professor_style')),
  format text not null check (format in ('mcq', 'short', 'case')),
  stem text not null,
  options jsonb,               -- [{label, text, explanation}]
  answer text not null,        -- letra correta (mcq) ou resposta-modelo
  explanation text not null,
  topic text not null,
  subtopic text,
  difficulty text not null default 'media' check (difficulty in ('facil', 'media', 'dificil')),
  cobranca text check (cobranca in ('decoreba', 'raciocinio', 'caso_clinico', 'pegadinha')),
  source_ref text,
  created_at timestamptz not null default now(),
  check (document_id is not null or subject_id is not null)
);
create index on public.questions (document_id);
create index on public.questions (subject_id);

create table public.professor_profiles (
  subject_id uuid primary key references public.subjects (id) on delete cascade,
  profile jsonb not null,
  exam_count int not null default 0,
  question_count int not null default 0,
  updated_at timestamptz not null default now()
);

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  mode text not null check (mode in ('material', 'professor')),
  question_ids uuid[] not null,
  duration_min int not null,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric,          -- 0..10
  predicted_grade numeric,
  result jsonb
);
create index on public.exams (user_id);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete cascade,
  exam_id uuid references public.exams (id) on delete cascade,
  answer text not null,
  is_correct boolean not null,
  score numeric,          -- 0..10 (discursivas)
  feedback text,
  topic text not null,
  created_at timestamptz not null default now()
);
create index on public.attempts (user_id, subject_id, topic, created_at desc);

create table public.topic_mastery (
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  topic text not null,
  mastery int not null check (mastery between 0 and 100),
  attempts_count int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, subject_id, topic)
);

create table public.daily_sessions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  subject_id uuid references public.subjects (id) on delete set null,
  items jsonb not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index on public.chat_messages (user_id, subject_id, created_at);

create table public.usage (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  month text not null,    -- YYYY-MM
  kind text not null check (kind in ('tutor', 'material', 'exam', 'ai_call')),
  model text,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.usage (user_id, month, kind);

create table public.error_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  item_type text not null check (item_type in ('summary', 'flashcard', 'question', 'chat')),
  item_id text not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'fixed', 'dismissed')),
  created_at timestamptz not null default now()
);
