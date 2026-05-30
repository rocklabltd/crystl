begin;

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  contact_name text,
  contact_method text not null check (contact_method in ('email', 'whatsapp', 'alibaba')),
  contact_value text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.supplier_rfqs
  add column if not exists supplier_id uuid references public.suppliers(id) on delete set null,
  add column if not exists supplier_contact_method text,
  add column if not exists supplier_contact_value text;

create index if not exists idx_suppliers_workspace_id on public.suppliers(workspace_id);
create index if not exists idx_supplier_rfqs_supplier_id on public.supplier_rfqs(supplier_id);

drop trigger if exists trg_suppliers_updated_at on public.suppliers;
create trigger trg_suppliers_updated_at
before update on public.suppliers
for each row execute procedure public.set_updated_at();

alter table public.suppliers enable row level security;

drop policy if exists "suppliers_select_member" on public.suppliers;
create policy "suppliers_select_member"
on public.suppliers
for select
to authenticated
using (public.is_workspace_member(workspace_id));

drop policy if exists "suppliers_modify_sales_up" on public.suppliers;
create policy "suppliers_modify_sales_up"
on public.suppliers
for all
to authenticated
using (public.is_workspace_role(workspace_id, array['owner','manager','sales']))
with check (public.is_workspace_role(workspace_id, array['owner','manager','sales']));

commit;
