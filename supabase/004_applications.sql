-- GEMS update 4: applications and business pages. Run this once in Supabase:
-- SQL Editor -> New query -> paste -> Run.
--   - Each business is linked to its owner's login, so after approval they can
--     log in and add products.
--   - Each business gets a page address (e.g. 'clay-and-kiln-x7k2' becomes
--     gems-maggie-pyke.vercel.app/shops/clay-and-kiln-x7k2).
--   - The application asks for the business's story: a summary (kept in the
--     existing "description" column), its origin and its purpose.
alter table public.businesses
  add column if not exists owner_user_id uuid unique references auth.users (id) on delete set null,
  add column if not exists slug text unique,
  add column if not exists origin text check (char_length(origin) <= 1000),
  add column if not exists purpose text check (char_length(purpose) <= 1000);

-- Give the test businesses from before this update a page address too.
update public.businesses
set slug = 'test-' || left(id::text, 8)
where slug is null;

alter table public.businesses alter column slug set not null;
