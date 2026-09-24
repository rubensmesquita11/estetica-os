-- Testes de RLS: um aluno não acessa dados de outro fora da sua turma.
-- Roda via `npm run test:rls` (supabase/tests/run.sh).

create schema if not exists tests;
create or replace function tests.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;
create or replace function tests.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
end $$;
grant usage on schema tests to anon, authenticated, service_role;
grant execute on all functions in schema tests to anon, authenticated, service_role;

-- ---------------------------------------------------------------- fixtures (como superuser)
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'alice@teste.com'),
  ('22222222-2222-4222-8222-222222222222', 'bob@teste.com');

insert into public.class_members (class_id, user_id)
values ('00000000-0000-4000-8000-0000000000c1', '11111111-1111-4111-8111-111111111111');

insert into public.subjects (id, owner_id, name) values
  ('b0b00000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'Farmaco do Bob');
insert into public.documents (id, sha256, file_name, mime, storage_path, status)
values ('b0b00000-0000-4000-8000-0000000000d1', 'bob-hash', 'bob.pdf', 'application/pdf', 'bob/x.pdf', 'ready');
insert into public.materials (document_id, subject_id, uploaded_by, title)
values ('b0b00000-0000-4000-8000-0000000000d1', 'b0b00000-0000-4000-8000-000000000001',
        '22222222-2222-4222-8222-222222222222', 'Material do Bob');
insert into public.document_chunks (document_id, page, content)
values ('b0b00000-0000-4000-8000-0000000000d1', 1, 'Betabloqueadores e furosemida no material secreto do Bob');
insert into public.attempts (user_id, question_id, answer, is_correct, topic)
select '22222222-2222-4222-8222-222222222222', id, 'A', false, 'x' from public.questions limit 1;
insert into public.chat_messages (user_id, role, content) values ('22222222-2222-4222-8222-222222222222', 'user', 'segredo');
insert into public.usage (user_id, month, kind) values ('22222222-2222-4222-8222-222222222222', '2026-01', 'tutor');

select tests.ok((select count(*) from public.profiles where id in
  ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')) = 2,
  'trigger cria profile para novos usuários');

-- ---------------------------------------------------------------- ALICE (membro da turma demo)
set role authenticated;
select tests.as_user('11111111-1111-4111-8111-111111111111');

select tests.ok((select count(*) from public.profiles) = 1, 'alice só vê o próprio profile');
select tests.ok((select count(*) from public.subjects where name = 'Cardiologia') = 1, 'alice vê matéria da turma');
select tests.ok((select count(*) from public.materials) = 2, 'alice vê materiais da turma (slides + prova)');
select tests.ok((select count(*) from public.document_chunks where document_id = '00000000-0000-4000-8000-0000000000d1') = 6, 'alice vê trechos da turma');
select tests.ok((select count(*) from public.summaries) = 1, 'alice vê resumo da turma');
select tests.ok((select count(*) from public.flashcards) = 10, 'alice vê flashcards da turma');
select tests.ok((select count(*) from public.questions) = 9, 'alice vê questões da turma (5 geradas + 4 prova)');
select tests.ok((select count(*) from public.professor_profiles) = 1, 'alice vê perfil do professor da turma');

select tests.ok((select count(*) from public.subjects where owner_id = '22222222-2222-4222-8222-222222222222') = 0, 'alice NÃO vê matéria do bob');
select tests.ok((select count(*) from public.documents where id = 'b0b00000-0000-4000-8000-0000000000d1') = 0, 'alice NÃO vê documento do bob');
select tests.ok((select count(*) from public.document_chunks where document_id = 'b0b00000-0000-4000-8000-0000000000d1') = 0, 'alice NÃO vê trechos do bob');
select tests.ok((select count(*) from public.attempts) = 0, 'alice NÃO vê tentativas do bob');
select tests.ok((select count(*) from public.chat_messages) = 0, 'alice NÃO vê chat do bob');
select tests.ok((select count(*) from public.usage) = 0, 'alice NÃO vê uso do bob');

update public.profiles set full_name = 'Alice' where id = '11111111-1111-4111-8111-111111111111';
select tests.ok((select full_name from public.profiles) = 'Alice', 'alice edita o próprio nome');

do $$ begin
  update public.profiles set plan = 'pro' where id = auth.uid();
  raise exception 'FALHOU: alice conseguiu virar pro sozinha';
exception when insufficient_privilege then raise notice 'ok - alice não altera o próprio plano';
end $$;

do $$ begin
  update public.profiles set xp = 99999 where id = auth.uid();
  raise exception 'FALHOU: alice alterou o próprio XP';
exception when insufficient_privilege then raise notice 'ok - alice não altera XP';
end $$;

do $$ begin
  update public.profiles set full_name = 'hack' where id = '22222222-2222-4222-8222-222222222222';
  if (select count(*) from public.profiles where full_name = 'hack') > 0 then raise exception 'FALHOU'; end if;
  raise notice 'ok - alice não edita profile do bob';
end $$;

do $$ begin
  insert into public.subjects (owner_id, name) values ('22222222-2222-4222-8222-222222222222', 'x');
  raise exception 'FALHOU: alice criou matéria em nome do bob';
exception when insufficient_privilege then raise notice 'ok - alice não cria matéria para outro';
end $$;

do $$ begin
  insert into public.subjects (owner_id, class_id, name)
  values (auth.uid(), gen_random_uuid(), 'x');
  raise exception 'FALHOU: alice criou matéria em turma alheia';
exception when insufficient_privilege then raise notice 'ok - alice não cria matéria em turma da qual não participa';
end $$;

insert into public.subjects (owner_id, name) values ('11111111-1111-4111-8111-111111111111', 'Pneumo da Alice');
select tests.ok((select count(*) from public.subjects where name = 'Pneumo da Alice') = 1, 'alice cria a própria matéria');

do $$ begin
  insert into public.flashcards (document_id, front, back, topic)
  values ('00000000-0000-4000-8000-0000000000d1', 'hack?', 'x', 'x');
  raise exception 'FALHOU: cliente inseriu flashcard';
exception when insufficient_privilege then raise notice 'ok - cliente não escreve conteúdo gerado';
end $$;

do $$ begin
  insert into public.attempts (user_id, question_id, answer, is_correct, topic)
  select auth.uid(), id, 'A', true, 'x' from public.questions limit 1;
  raise exception 'FALHOU: cliente inseriu tentativa';
exception when insufficient_privilege then raise notice 'ok - cliente não forja tentativas/XP';
end $$;

do $$ begin
  perform public.award_xp(auth.uid(), 1000);
  raise exception 'FALHOU: cliente chamou award_xp';
exception when insufficient_privilege then raise notice 'ok - award_xp bloqueado para o cliente';
end $$;

do $$ begin
  perform * from public.search_chunks('22222222-2222-4222-8222-222222222222', 'furosemida');
  raise exception 'FALHOU: cliente chamou search_chunks';
exception when insufficient_privilege then raise notice 'ok - search_chunks bloqueado para o cliente';
end $$;

do $$ begin
  perform public.join_class('NAOEXISTE');
  raise exception 'FALHOU: entrou em turma inexistente';
exception when raise_exception then
  if sqlerrm like 'FALHOU%' then raise; end if;
  raise notice 'ok - código de turma inválido é recusado';
end $$;

do $$ begin
  insert into storage.objects (bucket_id, name) values ('materials', '22222222-2222-4222-8222-222222222222/x.pdf');
  raise exception 'FALHOU: alice subiu arquivo na pasta do bob';
exception when insufficient_privilege then raise notice 'ok - storage: só na própria pasta';
end $$;
insert into storage.objects (bucket_id, name) values ('materials', '11111111-1111-4111-8111-111111111111/aula.pdf');
select tests.ok(true, 'storage: alice sobe na própria pasta');

insert into public.error_reports (user_id, item_type, item_id, reason)
values (auth.uid(), 'flashcard', 'x', 'Resposta errada');
select tests.ok((select count(*) from public.error_reports) = 1, 'alice reporta erro');

-- ---------------------------------------------------------------- BOB (fora da turma)
select tests.as_user('22222222-2222-4222-8222-222222222222');
select tests.ok((select count(*) from public.subjects) = 1, 'bob vê só a própria matéria');
select tests.ok((select count(*) from public.summaries) = 0, 'bob NÃO vê resumo da turma demo');
select tests.ok((select count(*) from public.flashcards) = 0, 'bob NÃO vê flashcards da turma demo');
select tests.ok((select count(*) from public.professor_profiles) = 0, 'bob NÃO vê perfil do professor da turma demo');
select tests.ok((select count(*) from public.subjects where name = 'Pneumo da Alice') = 0, 'bob NÃO vê matéria da alice');
select tests.ok((select count(*) from public.error_reports) = 0, 'bob NÃO vê reports da alice');

-- bob entra na turma e passa a ver o conteúdo já processado
select public.join_class('demo2026');
select tests.ok((select count(*) from public.flashcards) = 10, 'bob entra na turma e vê os mesmos flashcards (sem reprocessar)');

-- ---------------------------------------------------------------- ANON
reset role;
set role anon;
select tests.as_user(null);
select tests.ok((select count(*) from public.subjects) = 0, 'anon não vê matérias');
select tests.ok((select count(*) from public.documents) = 0, 'anon não vê documentos');

-- ---------------------------------------------------------------- SERVICE (API)
reset role;
set role service_role;
select tests.ok((select count(*) from public.search_chunks('11111111-1111-4111-8111-111111111111', 'furosemida mortalidade')) >= 1,
  'search_chunks acha trecho da turma');
select tests.ok((select count(*) from public.search_chunks('11111111-1111-4111-8111-111111111111', 'furosemida mortalidade')
                 where document_id = 'b0b00000-0000-4000-8000-0000000000d1') = 0,
  'search_chunks NÃO devolve trecho do bob para a alice');
select tests.ok((select page from public.search_chunks('11111111-1111-4111-8111-111111111111', 'quatro pilares mortalidade') limit 1) = 6,
  'search_chunks ranqueia o slide certo');

select public.award_xp('11111111-1111-4111-8111-111111111111', 10);
select tests.ok((select xp from public.profiles where id = '11111111-1111-4111-8111-111111111111') = 10, 'award_xp soma XP');
select tests.ok((select streak from public.profiles where id = '11111111-1111-4111-8111-111111111111') = 1, 'primeiro dia: streak 1');
reset role;
update public.profiles set last_active_date = (now() at time zone 'America/Sao_Paulo')::date - 1, streak = 4
  where id = '11111111-1111-4111-8111-111111111111';
select public.award_xp('11111111-1111-4111-8111-111111111111', 5);
select tests.ok((select streak from public.profiles where id = '11111111-1111-4111-8111-111111111111') = 5, 'dia seguido: streak +1');
update public.profiles set last_active_date = (now() at time zone 'America/Sao_Paulo')::date - 3
  where id = '11111111-1111-4111-8111-111111111111';
select public.award_xp('11111111-1111-4111-8111-111111111111', 5);
select tests.ok((select streak from public.profiles where id = '11111111-1111-4111-8111-111111111111') = 1, 'pulou dia: streak volta a 1');

insert into public.attempts (user_id, question_id, subject_id, answer, is_correct, topic)
select '11111111-1111-4111-8111-111111111111', id, '00000000-0000-4000-8000-0000000000a1', 'A', ok, 'Tratamento'
from (select id from public.questions limit 1) q, (values (true), (true), (false), (true)) v(ok);
select tests.ok(public.refresh_mastery('11111111-1111-4111-8111-111111111111', '00000000-0000-4000-8000-0000000000a1', 'Tratamento') = 75,
  'domínio = 75% com 3 de 4 acertos');

-- exclusão de conta apaga tudo em cascata
delete from auth.users where id = '22222222-2222-4222-8222-222222222222';
select tests.ok((select count(*) from public.chat_messages where user_id = '22222222-2222-4222-8222-222222222222') = 0
  and (select count(*) from public.materials where uploaded_by = '22222222-2222-4222-8222-222222222222') = 0,
  'excluir usuário apaga os dados dele em cascata');
