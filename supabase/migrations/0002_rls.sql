-- Row Level Security em TODAS as tabelas.
-- Regra geral: o cliente (anon key + JWT) só LÊ o que é dele ou da sua turma.
-- Escritas sensíveis (plano, XP, conteúdo gerado, tentativas) passam pela API
-- com service role, que ignora RLS.

-- ---------------------------------------------------------------- helpers
create or replace function public.is_class_member(p_class uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_class is not null and exists (
    select 1 from class_members where class_id = p_class and user_id = auth.uid()
  );
$$;

create or replace function public.can_see_subject(p_subject uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from subjects s
    where s.id = p_subject and (s.owner_id = auth.uid() or public.is_class_member(s.class_id))
  );
$$;

create or replace function public.can_see_document(p_document uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from materials m
    where m.document_id = p_document
      and (m.uploaded_by = auth.uid() or public.is_class_member(m.class_id))
  );
$$;

-- ---------------------------------------------------------------- ativar RLS
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.subjects enable row level security;
alter table public.documents enable row level security;
alter table public.materials enable row level security;
alter table public.document_chunks enable row level security;
alter table public.summaries enable row level security;
alter table public.flashcards enable row level security;
alter table public.flashcard_reviews enable row level security;
alter table public.questions enable row level security;
alter table public.professor_profiles enable row level security;
alter table public.exams enable row level security;
alter table public.attempts enable row level security;
alter table public.topic_mastery enable row level security;
alter table public.daily_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.usage enable row level security;
alter table public.error_reports enable row level security;

-- ---------------------------------------------------------------- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- O cliente só altera campos de cadastro. Plano, XP e streak são da API.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, university, semester, consent_at, onboarded) on public.profiles to authenticated;

-- ---------------------------------------------------------------- turmas
create policy classes_select on public.classes for select to authenticated
  using (public.is_class_member(id) or created_by = auth.uid());
create policy class_members_select on public.class_members for select to authenticated
  using (user_id = auth.uid() or public.is_class_member(class_id));
create policy class_members_leave on public.class_members for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------- matérias
create policy subjects_select on public.subjects for select to authenticated
  using (owner_id = auth.uid() or public.is_class_member(class_id));
create policy subjects_insert on public.subjects for insert to authenticated
  with check (owner_id = auth.uid() and (class_id is null or public.is_class_member(class_id)));
create policy subjects_update on public.subjects for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and (class_id is null or public.is_class_member(class_id)));
create policy subjects_delete on public.subjects for delete to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------- materiais e conteúdo
create policy materials_select on public.materials for select to authenticated
  using (uploaded_by = auth.uid() or public.is_class_member(class_id));
create policy materials_delete on public.materials for delete to authenticated
  using (uploaded_by = auth.uid());

create policy documents_select on public.documents for select to authenticated
  using (public.can_see_document(id));
create policy chunks_select on public.document_chunks for select to authenticated
  using (public.can_see_document(document_id));
create policy summaries_select on public.summaries for select to authenticated
  using (public.can_see_document(document_id));
create policy flashcards_select on public.flashcards for select to authenticated
  using (public.can_see_document(document_id));
create policy questions_select on public.questions for select to authenticated
  using (
    (document_id is not null and public.can_see_document(document_id))
    or (subject_id is not null and public.can_see_subject(subject_id))
  );
create policy professor_profiles_select on public.professor_profiles for select to authenticated
  using (public.can_see_subject(subject_id));

-- ---------------------------------------------------------------- dados do aluno (só leitura)
create policy reviews_select on public.flashcard_reviews for select to authenticated
  using (user_id = auth.uid());
create policy exams_select on public.exams for select to authenticated
  using (user_id = auth.uid());
create policy attempts_select on public.attempts for select to authenticated
  using (user_id = auth.uid());
create policy mastery_select on public.topic_mastery for select to authenticated
  using (user_id = auth.uid());
create policy daily_select on public.daily_sessions for select to authenticated
  using (user_id = auth.uid());
create policy chat_select on public.chat_messages for select to authenticated
  using (user_id = auth.uid());
create policy usage_select on public.usage for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------- reportar erro
create policy reports_insert on public.error_reports for insert to authenticated
  with check (user_id = auth.uid());
create policy reports_select on public.error_reports for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------- RPCs do cliente
-- Entrar numa turma pelo código de convite.
create or replace function public.join_class(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_class uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into v_class from classes where invite_code = upper(trim(p_code));
  if v_class is null then raise exception 'Código de turma inválido'; end if;
  insert into class_members (class_id, user_id) values (v_class, auth.uid())
    on conflict do nothing;
  return v_class;
end $$;

-- Criar turma (quem cria vira owner).
create or replace function public.create_class(p_name text, p_university text)
returns public.classes language plpgsql security definer set search_path = public as $$
declare v public.classes;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into classes (name, university, created_by) values (p_name, p_university, auth.uid())
    returning * into v;
  insert into class_members (class_id, user_id, role) values (v.id, auth.uid(), 'owner');
  return v;
end $$;

revoke execute on function public.join_class(text) from public, anon;
revoke execute on function public.create_class(text, text) from public, anon;
grant execute on function public.join_class(text) to authenticated;
grant execute on function public.create_class(text, text) to authenticated;
