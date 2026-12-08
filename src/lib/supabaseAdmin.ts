// SERVER-ONLY: connects to our Supabase database with the SECRET key, which can
// read and write everything. The "server-only" import makes the build fail if
// this file is ever pulled into code that runs in a visitor's browser.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "product-photos";

// Returns null if the Supabase settings are missing (e.g. on a laptop without them).
export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secretKey) return null;

  return createClient(url, secretKey, {
    // The server doesn't log in as a person, so don't try to keep a session.
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
