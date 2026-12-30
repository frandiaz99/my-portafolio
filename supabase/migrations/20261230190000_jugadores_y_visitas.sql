-- 1. Ranking: una fila por persona aunque se repitan las iniciales.
-- `player` es un número al azar que cada navegador se inventa; no sale nunca por la API.
drop function public.top_scores();
drop function public.save_score(text, integer, integer, integer);
drop view app.ranking;

alter table app.scores add column player uuid not null;
drop index app.scores_best;
create index scores_best on app.scores (player, initials, score desc, created_at);

-- Si en un mismo navegador juegan dos con distintas iniciales, son dos personas.
create view app.ranking with (security_invoker = true) as
  select (row_number() over (order by score desc, created_at, id))::integer as place, player, initials, score
  from (
    select distinct on (player, initials) id, player, initials, score, created_at
    from app.scores
    order by player, initials, score desc, created_at
  ) best;

-- Los diez mejores y, si quedó más abajo, también quien pregunta. `players` es cuántos jugaron en total.
create function public.top_scores(p_player uuid default null, p_initials text default null)
returns table (place integer, initials text, score integer, mine boolean, players integer)
language sql stable security definer set search_path = ''
as $$
  select r.place, r.initials, r.score, r.mine, r.players
  from (
    select k.place, k.initials, k.score,
      coalesce(k.player = p_player and k.initials = p_initials, false) as mine,
      (count(*) over ())::integer as players
    from app.ranking k
  ) r
  where r.place <= 10 or r.mine
  order by r.place;
$$;

-- Guarda una partida y devuelve el puesto. Frena lo grosero, no a alguien decidido a hacer trampa:
-- el puntaje lo cuenta el navegador.
create function public.save_score(p_initials text, p_score integer, p_lines integer, p_ms integer, p_player uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  pieces integer;
  result integer;
begin
  if p_player is null then
    raise exception 'player';
  end if;
  if p_initials is null or p_initials !~ '^[A-ZÑ]{3}$' then
    raise exception 'initials';
  end if;
  if p_initials = any (array[
    'ANO','ASS','CAC','CAK','CCA','CNT','COK','CUL','CUM','DCK','DIK','FAG','FCK','FKU','FUC','FUK','HDP','KKA',
    'KKK','KUN','LCD','LPM','MGO','MRD','NAZ','NGR','NIG','NZI','OGT','PIJ','PIS','PJA','PNE','PTA','PTO','PUT',
    'RAP','SEX','SUK','TET','TIT','VAG','VRG','WTF'
  ]) then
    raise exception 'blocked';
  end if;

  -- Cada línea da entre 100 y 200 puntos, y cada pieza que no completa ninguna, 10.
  -- El tablero tiene 140 lugares, así que las líneas limitan cuántas piezas pudo haber.
  if p_score is null or p_lines is null or p_ms is null
    or p_score <= 0 or p_score > 1000000 or p_score % 10 <> 0
    or p_lines < 0 or p_lines > 10000
    or p_score < p_lines * 100
    or p_score > p_lines * 200 + (p_lines * 10 + 140) / 4 * 10 then
    raise exception 'score';
  end if;
  pieces := greatest(ceil(p_lines * 2.5)::integer, (p_score - p_lines * 200) / 10);
  if p_ms < pieces * 60 then
    raise exception 'score';
  end if;

  perform pg_advisory_xact_lock(7311);
  if (select count(*) from app.scores s where s.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'busy';
  end if;

  insert into app.scores (initials, score, lines, player) values (p_initials, p_score, p_lines, p_player);
  select r.place into result from app.ranking r where r.player = p_player and r.initials = p_initials;
  return result;
end;
$$;

-- 2. Visitas anónimas: cuánto duran, hasta dónde llegan y si jugaron. Sin nombre, IP ni nada que identifique.
create table app.visits (
  id uuid primary key,
  created_at timestamptz not null default now(),
  lang text not null check (lang in ('es', 'en')),
  seconds integer not null check (seconds between 0 and 14400),
  reached text not null check (reached ~ '^[a-z]{3,20}$'),
  played boolean not null
);
create index visits_recent on app.visits (created_at);
alter table app.visits enable row level security;

-- La página avisa varias veces durante la misma visita y acá se actualiza la fila. No devuelve nada.
create function public.log_visit(p_id uuid, p_lang text, p_seconds integer, p_reached text, p_played boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update app.visits v
  set seconds = greatest(v.seconds, least(p_seconds, 14400)), reached = p_reached, played = v.played or p_played
  where v.id = p_id and v.created_at > now() - interval '1 day';
  if found then
    return;
  end if;
  -- Un tope para que nadie llene la base a propósito.
  if (select count(*) from app.visits v where v.created_at > now() - interval '1 minute') >= 60 then
    return;
  end if;
  insert into app.visits (id, lang, seconds, reached, played)
  values (p_id, p_lang, least(p_seconds, 14400), p_reached, p_played)
  on conflict (id) do nothing;
end;
$$;

-- Para mirar desde Supabase: select * from app.visits_by_week;
create view app.visits_by_week with (security_invoker = true) as
  select
    date_trunc('week', created_at at time zone 'America/Argentina/Buenos_Aires')::date as semana,
    count(*) as visitas,
    round(percentile_cont(0.5) within group (order by seconds))::integer as segundos_tipicos,
    round(100.0 * count(*) filter (where reached in ('proyectos', 'contacto')) / count(*))::integer as "%_llego_a_proyectos",
    round(100.0 * count(*) filter (where reached = 'contacto') / count(*))::integer as "%_llego_al_final",
    round(100.0 * count(*) filter (where played) / count(*))::integer as "%_jugo"
  from app.visits
  group by 1
  order by 1 desc;

revoke execute on function public.top_scores(uuid, text) from public, authenticated;
revoke execute on function public.save_score(text, integer, integer, integer, uuid) from public, authenticated;
revoke execute on function public.log_visit(uuid, text, integer, text, boolean) from public, authenticated;
grant execute on function public.top_scores(uuid, text) to anon;
grant execute on function public.save_score(text, integer, integer, integer, uuid) to anon;
grant execute on function public.log_visit(uuid, text, integer, text, boolean) to anon;
