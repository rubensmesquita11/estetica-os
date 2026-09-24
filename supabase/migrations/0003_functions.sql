-- Funções usadas pela API (service role). Não expostas ao cliente.

-- Busca textual (tsvector, português) nos trechos que o aluno pode ver.
-- Usa OR entre os termos para aumentar o recall; o ts_rank ordena.
create or replace function public.search_chunks(
  p_user uuid, p_query text, p_subject uuid default null, p_limit int default 8
)
returns table (document_id uuid, file_name text, page int, content text, rank real)
language sql stable security definer set search_path = public as $$
  with q as (
    select nullif(replace(plainto_tsquery('portuguese', p_query)::text, '&', '|'), '')::tsquery as tsq
  ),
  visible as (
    select distinct m.document_id, m.title
    from materials m
    where (m.uploaded_by = p_user
           or exists (select 1 from class_members cm where cm.class_id = m.class_id and cm.user_id = p_user))
      and (p_subject is null or m.subject_id = p_subject)
      and m.kind = 'slides'
  )
  select c.document_id, v.title, c.page, c.content, ts_rank(c.tsv, q.tsq) as rank
  from document_chunks c
  join visible v on v.document_id = c.document_id
  cross join q
  where q.tsq is not null and c.tsv @@ q.tsq
  order by rank desc
  limit p_limit;
$$;

-- XP + streak (dia no fuso de São Paulo).
create or replace function public.award_xp(p_user uuid, p_xp int)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare
  v public.profiles;
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  update profiles set
    xp = xp + greatest(p_xp, 0),
    streak = case
      when last_active_date = today then streak
      when last_active_date = today - 1 then streak + 1
      else 1 end,
    last_active_date = today
  where id = p_user
  returning * into v;
  update profiles set best_streak = greatest(best_streak, streak) where id = p_user returning * into v;
  return v;
end $$;

-- Domínio do tema = % de acerto nas últimas 10 tentativas (discursiva conta nota/10).
create or replace function public.refresh_mastery(p_user uuid, p_subject uuid, p_topic text)
returns int language plpgsql security definer set search_path = public as $$
declare v_pct int; v_n int;
begin
  select round(100 * avg(coalesce(score / 10.0, case when is_correct then 1 else 0 end)))::int, count(*)
    into v_pct, v_n
  from (
    select score, is_correct from attempts
    where user_id = p_user and subject_id = p_subject and topic = p_topic
    order by created_at desc limit 10
  ) t;
  if v_n = 0 then return null; end if;
  insert into topic_mastery (user_id, subject_id, topic, mastery, attempts_count, updated_at)
  values (p_user, p_subject, p_topic, v_pct, v_n, now())
  on conflict (user_id, subject_id, topic)
  do update set mastery = excluded.mastery, attempts_count = excluded.attempts_count, updated_at = now();
  return v_pct;
end $$;

revoke execute on function public.search_chunks(uuid, text, uuid, int) from public, anon, authenticated;
revoke execute on function public.award_xp(uuid, int) from public, anon, authenticated;
revoke execute on function public.refresh_mastery(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.search_chunks(uuid, text, uuid, int) to service_role;
grant execute on function public.award_xp(uuid, int) to service_role;
grant execute on function public.refresh_mastery(uuid, uuid, text) to service_role;
