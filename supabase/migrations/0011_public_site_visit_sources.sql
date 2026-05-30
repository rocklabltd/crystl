alter table public.public_site_visits
  add column if not exists source_label text,
  add column if not exists referrer_url text,
  add column if not exists referrer_host text;

create index if not exists public_site_visits_workspace_source_idx
  on public.public_site_visits (workspace_id, source_label, visited_on desc);
