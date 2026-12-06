-- Specter Angler — first schema (phase 1)
-- Local-first: the app works without an account. These tables hold the optional cloud copy
-- of an angler's own data. Every row belongs to one user and only that user can see it.
-- Partners (v2) get a waitlist table only; the full partner model comes later.

create extension if not exists postgis;

-- ---------------------------------------------------------------- spots
create table public.spots (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  kind        text not null default 'user'
              check (kind in ('user','breakwater','groyne','pier','reef','cape','boat','offshore')),
  geom        geography(Point, 4326) not null,
  lat         double precision generated always as (st_y(geom::geometry)) stored,
  lng         double precision generated always as (st_x(geom::geometry)) stored,
  notes       text check (char_length(notes) <= 2000),
  is_private  boolean not null default true,      -- sharing arrives in v2; private is the default forever
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz                          -- soft delete so sync can propagate removals
);
create index spots_owner_idx on public.spots(owner);
create index spots_geom_idx on public.spots using gist(geom);

-- ---------------------------------------------------------------- tide calibrations (per spot)
create table public.tide_calibrations (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spot_id     uuid references public.spots(id) on delete cascade,
  geom        geography(Point, 4326) not null,
  kind        text not null check (kind in ('high','low')),
  offset_min  integer not null check (offset_min between -240 and 240),
  observed_at timestamptz not null default now()
);
create index tide_cal_owner_idx on public.tide_calibrations(owner);

-- ---------------------------------------------------------------- catch log
create table public.catches (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spot_id     uuid references public.spots(id) on delete set null,
  caught_at   timestamptz not null default now(),
  species     text check (char_length(species) <= 80),
  lure        text check (char_length(lure) <= 80),
  weight_kg   numeric(6,2) check (weight_kg >= 0),
  length_cm   numeric(6,1) check (length_cm >= 0),
  released    boolean,
  notes       text check (char_length(notes) <= 2000),
  conditions  jsonb,            -- score, tide state, wind, waves... snapshot at catch time
  photos      text[] not null default '{}',   -- storage paths: catch-photos/<owner>/<file>
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index catches_owner_idx on public.catches(owner, caught_at desc);

-- ---------------------------------------------------------------- partner waitlist (v2 prep, no partner features yet)
create table public.partner_interest (
  id          uuid primary key default gen_random_uuid(),
  business    text not null check (char_length(business) between 2 and 120),
  country     text not null check (country in ('BH','SA','AE','KW','QA','OM')),
  contact     text not null check (char_length(contact) between 5 and 120),
  kind        text check (kind in ('shop','brand','guide','charter','other')),
  note        text check (char_length(note) <= 1000),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger spots_touch   before update on public.spots   for each row execute function public.touch_updated_at();
create trigger catches_touch before update on public.catches for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- row level security
alter table public.spots              enable row level security;
alter table public.tide_calibrations  enable row level security;
alter table public.catches            enable row level security;
alter table public.partner_interest   enable row level security;

-- own rows only
create policy spots_own   on public.spots             for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy tidecal_own on public.tide_calibrations for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy catches_own on public.catches           for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

-- anyone may register interest; nobody can read the list through the API (we read it in the dashboard)
create policy partner_interest_insert on public.partner_interest for insert to anon, authenticated with check (true);

-- ---------------------------------------------------------------- photo storage (private, one folder per user)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catch-photos', 'catch-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy photos_own_read   on storage.objects for select to authenticated
  using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_own_write  on storage.objects for insert to authenticated
  with check (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_own_update on storage.objects for update to authenticated
  using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_own_delete on storage.objects for delete to authenticated
  using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- account deletion (required by Apple and Google)
-- Called from the app by the signed-in user. Deleting the auth user cascades to every table above.
-- Photos are not covered by the cascade and Supabase does not allow deleting storage rows in SQL,
-- so the app removes the user's photo folder through the Storage API first, then calls this.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
