create table if not exists public.public_site_visits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  visitor_key text not null,
  page_path text not null default '/',
  host text,
  first_seen_at timestamptz not null default timezone('utc', now()),
  last_seen_at timestamptz not null default timezone('utc', now()),
  visited_on date not null default (timezone('utc', now())::date),
  page_views integer not null default 1
);

create unique index if not exists public_site_visits_workspace_visitor_day_idx
  on public.public_site_visits (workspace_id, visitor_key, visited_on);

create index if not exists public_site_visits_workspace_day_idx
  on public.public_site_visits (workspace_id, visited_on desc);

alter table public.public_site_visits enable row level security;
