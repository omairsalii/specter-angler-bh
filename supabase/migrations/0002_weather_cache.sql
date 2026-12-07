-- Server-side cache for the weather proxy (Edge Function "conditions").
-- One row per ~5 km cell and forecast length. Only the Edge Function (service role) touches it:
-- RLS is on and there are no policies, so the app cannot read or write it directly.
create table public.weather_cache (
  key         text primary key,           -- e.g. "3:26.10:50.55"
  payload     jsonb not null,
  fetched_at  timestamptz not null default now()
);
alter table public.weather_cache enable row level security;

-- Housekeeping: drop entries older than a day (call from a scheduled job or let the function do it).
create or replace function public.prune_weather_cache() returns void language sql security definer set search_path = public as $$
  delete from public.weather_cache where fetched_at < now() - interval '1 day';
$$;
revoke all on function public.prune_weather_cache() from public, anon, authenticated;
