begin;

alter table public.workspaces
  add column if not exists public_postal_address text;

commit;
