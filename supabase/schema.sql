-- GEMS database setup. Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- (This is the full, up-to-date setup for a brand-new database. The live database
-- was set up with an earlier version, then updated with 002_more_filters.sql, 003_instagram.sql and 004_applications.sql.)
-- It creates the tables for businesses and their products, and a storage area for photos.

-- Businesses that sign up (or that the GEMS admin adds).
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid unique references auth.users (id) on delete set null, -- the owner's login
  slug text not null unique,            -- the page address: /shops/<slug>
  name text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 1000), -- the short summary
  origin text check (char_length(origin) <= 1000),           -- how it started
  purpose text check (char_length(purpose) <= 1000),         -- why it exists
  address text not null check (char_length(address) <= 300),
  neighbourhood text not null,          -- used to estimate distance
  latitude double precision,
  longitude double precision,
  website text check (char_length(website) <= 300),
  instagram text check (char_length(instagram) <= 30), -- handle, without the @ (a business gives this, a website, or both)

  -- Private contact details: never shown on the public site.
  owner_name text not null check (char_length(owner_name) <= 120),
  contact_email text not null check (char_length(contact_email) <= 200),
  contact_phone text check (char_length(contact_phone) <= 40),

  -- Filters the owner declares (e.g. 'women-owned'), and which GEMS has checked.
  -- The list of possible tags lives in src/data/tags.ts.
  tags text[] not null default '{}',
  verified_tags text[] not null default '{}',
  certifications text check (char_length(certifications) <= 300),

  -- New sign-ups wait as 'pending' until the admin approves them.
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,

  -- Every business needs an Instagram, a website, or both.
  constraint businesses_instagram_or_website
    check (instagram is not null or website is not null)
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
  tags text[] not null default '{}',    -- product filters (e.g. 'handmade')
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
