-- GEMS update 3: Instagram. Run this once in Supabase: SQL Editor -> New query
-- -> paste -> Run. Adds a place for each business's Instagram handle (e.g.
-- 'myshop', without the @), and a rule that every NEW business must have an
-- Instagram, a website, or both. ("not valid" means older test sign-ups that
-- have neither are left alone; the rule applies from now on.)
alter table public.businesses
  add column if not exists instagram text check (char_length(instagram) <= 30);

alter table public.businesses
  add constraint businesses_instagram_or_website
  check (instagram is not null or website is not null) not valid;
