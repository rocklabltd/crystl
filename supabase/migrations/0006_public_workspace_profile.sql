begin;

alter table public.workspaces
  add column if not exists assistant_name text,
  add column if not exists public_phone text,
  add column if not exists public_email text;

commit;
