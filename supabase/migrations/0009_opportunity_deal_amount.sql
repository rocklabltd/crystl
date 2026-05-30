alter table public.opportunities
add column if not exists deal_amount numeric(12,2);
