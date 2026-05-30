alter table public.workspaces
  add column if not exists admin_notification_email text,
  add column if not exists inbound_email_poll_hour integer not null default 6;

alter table public.workspaces
  drop constraint if exists workspaces_inbound_email_poll_hour_check;

alter table public.workspaces
  add constraint workspaces_inbound_email_poll_hour_check
  check (inbound_email_poll_hour between 0 and 23);
