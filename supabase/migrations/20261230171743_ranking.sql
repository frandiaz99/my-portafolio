-- Ranking de Desarme. La tabla vive en un esquema que la API no expone:
-- la página solo puede llamar a top_scores() y save_score().
create schema app;

create table app.scores (
  id bigint generated always as identity primary key,
  initials text not null check (initials ~ '^[A-ZÑ]{3}$'),
  score integer not null check (score > 0),
  lines integer not null check (lines >= 0),
  created_at timestamptz not null default now()
);
create index scores_best on app.scores (initials, score desc, created_at);
create index scores_recent on app.scores (created_at);
alter table app.scores enable row level security;

-- Cada uno aparece una vez, con su mejor puntaje. Si empatan, va primero quien llegó antes.
create view app.ranking with (security_invoker = true) as
  select (row_number() over (order by score desc, created_at))::integer as place, initials, score
  from (
    select distinct on (initials) initials, score, created_at
    from app.scores
    order by initials, score desc, created_at
  ) best;

create function public.top_scores()
returns table (place integer, initials text, score integer)
language sql stable security definer set search_path = ''
as $$
  select r.place, r.initials, r.score from app.ranking r order by r.place limit 10;
$$;

-- Guarda una partida y devuelve el puesto. Frena lo grosero, no a alguien decidido a hacer trampa:
-- el puntaje lo cuenta el navegador.
create function public.save_score(p_initials text, p_score integer, p_lines integer, p_ms integer)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  pieces integer;
  result integer;
begin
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

  insert into app.scores (initials, score, lines) values (p_initials, p_score, p_lines);
  select r.place into result from app.ranking r where r.initials = p_initials;
  return result;
end;
$$;

revoke execute on function public.top_scores() from public, authenticated;
revoke execute on function public.save_score(text, integer, integer, integer) from public, authenticated;
grant execute on function public.top_scores() to anon;
grant execute on function public.save_score(text, integer, integer, integer) to anon;
