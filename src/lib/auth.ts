// SERVER-ONLY: who is logged in? Used by the admin area (/admin) and by business
// owners' accounts (/account).
//
// Logging in uses Supabase Auth with the PUBLIC key: it can only check an email
// and password, and it remembers the login in a cookie. It can't read any
// business data (the database rules block the public key). Business data is only
// read with the secret key (src/lib/supabaseAdmin.ts), and only after
// requireAdmin() or requireOwner() has confirmed who the person is.
import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";

export function supabaseAuthSettings() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_ANON_KEY;
  if (!url || !publicKey) return null;
  return { url, publicKey };
}

// A Supabase client that reads (and, in Server Actions, writes) the login cookie.
export async function createAuthClient() {
  const settings = supabaseAuthSettings();
  if (!settings) throw new Error("Supabase settings are missing");
  const cookieStore = await cookies();
  return createServerClient(settings.url, settings.publicKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Pages can't change cookies; only Server Actions can. That's fine:
          // src/proxy.ts keeps the login fresh before each admin page loads.
        }
      },
    },
  });
}

// The admin emails, from the ADMIN_EMAILS setting in Vercel (comma-separated).
export function isAdminEmail(email: string | undefined | null) {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

// The logged-in person, or null. getUser() asks Supabase to confirm the login,
// so a faked cookie won't work.
export async function getCurrentUser(): Promise<{
  id: string;
  email: string;
} | null> {
  // Tell Next.js this must run fresh for every visit. Without it, a build that
  // lacks the Supabase settings would save a permanent "go to login" page.
  await connection();
  if (!supabaseAuthSettings()) return null;
  const supabase = await createAuthClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return null;
  return { id: data.user.id, email: data.user.email };
}

// Returns the admin's email, or null if nobody (allowed) is logged in.
export async function getAdminEmail(): Promise<string | null> {
  const user = await getCurrentUser();
  return user && isAdminEmail(user.email) ? user.email : null;
}

// For admin pages and actions: carry on only if an admin is logged in,
// otherwise send them to the admin login page.
export async function requireAdmin(): Promise<string> {
  const email = await getAdminEmail();
  if (!email) redirect("/admin/login");
  return email;
}

// For business owners' pages and actions: carry on only if someone is logged
// in, otherwise send them to the owners' login page.
export async function requireOwner(): Promise<{ id: string; email: string }> {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login");
  return user;
}
