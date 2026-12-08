-- GEMS update 2: more filters. Run this once in Supabase: SQL Editor -> New query
-- -> paste -> Run. It replaces the two yes/no questions (Black-owned, eco-certified)
-- with lists of tags, so businesses and products can have any of the 16 filters.

-- Tags for the business (e.g. 'women-owned'), and which of them GEMS has checked.
alter table public.businesses
  add column if not exists tags text[] not null default '{}',
  add column if not exists verified_tags text[] not null default '{}',
  add column if not exists certifications text check (char_length(certifications) <= 300);

-- Tags for each product (e.g. 'handmade').
alter table public.products
  add column if not exists tags text[] not null default '{}';

-- Keep the answers from any sign-ups made before this update.
update public.businesses
set
  tags = array_remove(array[
    case when black_owned then 'black-owned' end,
    case when eco_certified then 'eco-friendly' end
  ], null),
  verified_tags = array_remove(array[
    case when black_owned and black_owned_verified then 'black-owned' end,
    case when eco_certified and eco_verified then 'eco-friendly' end
  ], null),
  certifications = eco_certification;

-- Remove the old yes/no columns, which the tags replace.
alter table public.businesses
  drop column black_owned,
  drop column black_owned_verified,
  drop column eco_certified,
  drop column eco_certification,
  drop column eco_verified;
