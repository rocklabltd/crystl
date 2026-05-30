alter table public.form_fields
  add column if not exists step_key text,
  add column if not exists step_title text;

update public.form_fields
set
  step_key = coalesce(
    step_key,
    case
      when field_key in ('full_name', 'email', 'phone', 'brand_or_company_name', 'country') then 'company-contact'
      when field_key in ('extra_notes') then 'anything-else'
      else 'product-details'
    end
  ),
  step_title = coalesce(
    step_title,
    case
      when field_key in ('full_name', 'email', 'phone', 'brand_or_company_name', 'country') then 'Company and contact'
      when field_key in ('extra_notes') then 'Anything else'
      else 'Product details'
    end
  )
where step_key is null or step_title is null;
