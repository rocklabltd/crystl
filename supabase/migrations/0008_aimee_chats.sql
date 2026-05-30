begin;

create table if not exists public.aimee_chats (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  session_key text not null,
  status text not null default 'active' check (status in ('active', 'submitted_enquiry', 'jumped_to_email')),
  transcript_json jsonb not null default '[]'::jsonb,
  draft_json jsonb not null default '{}'::jsonb,
  last_message_preview text,
  enquiry_request_id uuid references public.requests(id) on delete set null,
  ref_code text,
  jumped_to_email_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, session_key)
);

create index if not exists idx_aimee_chats_workspace_id on public.aimee_chats(workspace_id);
create index if not exists idx_aimee_chats_status on public.aimee_chats(status);
create index if not exists idx_aimee_chats_updated_at on public.aimee_chats(updated_at desc);

drop trigger if exists trg_aimee_chats_updated_at on public.aimee_chats;
create trigger trg_aimee_chats_updated_at
before update on public.aimee_chats
for each row execute procedure public.set_updated_at();

alter table public.aimee_chats enable row level security;

drop policy if exists "aimee_chats_select_member" on public.aimee_chats;
create policy "aimee_chats_select_member"
on public.aimee_chats
for select
to authenticated
using (public.is_workspace_member(workspace_id));

drop policy if exists "aimee_chats_modify_sales_up" on public.aimee_chats;
create policy "aimee_chats_modify_sales_up"
on public.aimee_chats
for all
to authenticated
using (public.is_workspace_role(workspace_id, array['owner','manager','sales']))
with check (public.is_workspace_role(workspace_id, array['owner','manager','sales']));

commit;
