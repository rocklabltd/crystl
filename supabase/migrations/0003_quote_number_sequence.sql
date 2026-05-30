begin;

create sequence if not exists public.workspace_quote_sequence start 1;

create or replace function public.generate_workspace_quote_number(target_workspace_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  workspace_prefix text;
  next_num bigint;
begin
  select coalesce(quote_prefix, 'Q')
  into workspace_prefix
  from public.workspaces
  where id = target_workspace_id;

  if workspace_prefix is null then
    raise exception 'Workspace not found for quote number generation';
  end if;

  next_num := nextval('public.workspace_quote_sequence');

  return workspace_prefix || '-Q-' || lpad(next_num::text, 4, '0') || '-V1';
end;
$$;

create unique index if not exists idx_customer_quotes_quote_number_unique
on public.customer_quotes(quote_number);

commit;
