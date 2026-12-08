-- GEMS database setup. Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It creates the tables for businesses and their products, and a storage area for photos.

-- Businesses that sign up (or that the GEMS admin adds).
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 1000),
  address text not null check (char_length(address) <= 300),
  neighbourhood text not null,          -- used to estimate distance
  latitude double precision,
  longitude double precision,
  website text check (char_length(website) <= 300),

  -- Private contact details: never shown on the public site.
  owner_name text not null check (char_length(owner_name) <= 120),
  contact_email text not null check (char_length(contact_email) <= 200),
  contact_phone text check (char_length(contact_phone) <= 40),

  -- What the owner declares, and whether GEMS has checked it.
  black_owned boolean not null default false,
  black_owned_verified boolean not null default false,
  eco_certified boolean not null default false,
  eco_certification text check (char_length(eco_certification) <= 200),
  eco_verified boolean not null default false,

  -- New sign-ups wait as 'pending' until the admin approves them.
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Products each business sells.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null check (char_length(category) <= 60),
  description text check (char_length(description) <= 500),
  price_cad numeric(10, 2) not null check (price_cad >= 0),
  photo_path text,                      -- where the photo is kept in storage
  created_at timestamptz not null default now()
);

create index products_business_id_idx on public.products (business_id);
create index businesses_status_idx on public.businesses (status);

-- Security: turn on "row level security" and add NO rules. That means the public
-- (browser) keys can't read or change anything. Only GEMS's server code, which uses
-- the secret key, can, and it only ever shows approved businesses.
alter table public.businesses enable row level security;
alter table public.products enable row level security;

-- Storage for product photos (max 5 MB each; JPG, PNG or WebP). Photos are viewable
-- by link, because they appear on the site. Only GEMS's server code can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
