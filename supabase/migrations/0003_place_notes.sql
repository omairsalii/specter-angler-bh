-- Community notes on public places (marinas, marine fuel, slipways, harbours).
-- Anyone can read visible notes; only signed-in anglers can write, and only their own.
-- Private fishing spots are never involved: a note is tied to a public place key, not to a user's spot.
-- App store rules for user content (Apple 1.2): report, block (on the device), auto-hide on reports,
-- and the owner can remove anything from the dashboard.

-- ---------------------------------------------------------------- notes
create table public.place_notes (
  id          uuid primary key default gen_random_uuid(),
  author      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  place_key   text not null check (place_key ~ '^[a-z]+:[a-z]:-?[0-9]+\.[0-9]{4},-?[0-9]+\.[0-9]{4}$'),
  geom        geography(Point, 4326) not null,
  rating      smallint check (rating between 1 and 5),
  tags        text[] not null default '{}'
              check (tags <@ array['fuel_ok','fuel_none','open','closed','crowded','good_fishing','ramp_ok','hazard','facilities']::text[]
                     and cardinality(tags) <= 5),
  body        text not null check (char_length(btrim(body)) between 3 and 500),
  lang        text check (char_length(lang) <= 8),
  hidden      boolean not null default false,   -- set by reports or by the owner in the dashboard
  reports     integer not null default 0,
  created_at  timestamptz not null default now()
);
create index place_notes_key_idx on public.place_notes(place_key, created_at desc) where not hidden;
create index place_notes_author_idx on public.place_notes(author, created_at desc);
create index place_notes_geom_idx on public.place_notes using gist(geom);

-- Writers cannot set moderation fields, and flooding is capped: 20 notes a day per angler.
create or replace function public.place_notes_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.author := auth.uid();
  new.hidden := false;
  new.reports := 0;
  new.created_at := now();
  if (select count(*) from public.place_notes where author = new.author and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many notes today';
  end if;
  return new;
end $$;
create trigger place_notes_guard before insert on public.place_notes for each row execute function public.place_notes_guard();

alter table public.place_notes enable row level security;
create policy place_notes_read   on public.place_notes for select to anon, authenticated using (not hidden or author = auth.uid());
create policy place_notes_insert on public.place_notes for insert to authenticated with check (author = auth.uid());
create policy place_notes_delete on public.place_notes for delete to authenticated using (author = auth.uid());
-- No update policy: a note is deleted and written again, so reports cannot be dodged by editing.

-- ---------------------------------------------------------------- reports
create table public.place_note_reports (
  note_id     uuid not null references public.place_notes(id) on delete cascade,
  reporter    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason      text not null check (reason in ('wrong','offensive','spam','other')),
  created_at  timestamptz not null default now(),
  primary key (note_id, reporter)
);
alter table public.place_note_reports enable row level security;
create policy place_note_reports_insert on public.place_note_reports for insert to authenticated with check (reporter = auth.uid());
-- Nobody reads reports through the API: the owner reviews them in the dashboard.

-- Three reports from different anglers hide a note until the owner looks at it.
create or replace function public.place_note_reported() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.place_notes
     set reports = reports + 1,
         hidden = hidden or reports + 1 >= 3
   where id = new.note_id;
  return new;
end $$;
create trigger place_note_reported after insert on public.place_note_reports for each row execute function public.place_note_reported();

-- ---------------------------------------------------------------- summary per place (for the card header)
create or replace view public.place_note_summary with (security_invoker = true) as
  select place_key, count(*)::int as notes, round(avg(rating)::numeric, 1) as rating, max(created_at) as latest
    from public.place_notes
   where not hidden
   group by place_key;
grant select on public.place_note_summary to anon, authenticated;
