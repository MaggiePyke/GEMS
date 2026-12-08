"use server";
// SERVER ACTIONS for business owners (/account). "use server" means these run
// on the server, even though buttons in the browser trigger them. Anyone could
// try to call them directly, so EVERY action checks who is logged in, that the
// business is theirs, and (to add products) that GEMS has APPROVED it.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod/v4";
import type { LoginState } from "@/components/LoginForm";
import { CATEGORIES, MAX_PRODUCTS } from "@/data/listingOptions";
import { PRODUCT_TAG_IDS } from "@/data/tags";
import {
  createAuthClient,
  requireOwner,
  supabaseAuthSettings,
} from "@/lib/auth";
import { db } from "@/lib/catalog";
import { PHOTO_BUCKET } from "@/lib/supabaseAdmin";

export async function logIn(
  _previous: LoginState,
  form: FormData,
): Promise<LoginState> {
  if (!supabaseAuthSettings()) {
    return { error: "Logging in isn't set up yet." };
  }
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) {
    return { error: "Please enter your email and password.", email };
  }
  const supabase = await createAuthClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // Same message for a wrong email or a wrong password, so nobody can use this
  // page to find out which emails have accounts.
  if (error) return { error: "That email and password don't match.", email };
  redirect("/account");
}

export async function logOut() {
  if (supabaseAuthSettings()) {
    const supabase = await createAuthClient();
    await supabase.auth.signOut();
  }
  redirect("/account/login");
}

// The logged-in owner's business, but only if GEMS has approved it.
async function requireApprovedBusiness() {
  const user = await requireOwner();
  const { data, error } = await db()
    .from("businesses")
    .select("id, slug, status, products(count)")
    .eq("owner_user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.status !== "approved") return null;
  const count = (data.products as { count: number }[])[0]?.count ?? 0;
  return { id: data.id as string, slug: data.slug as string, count };
}

export type UploadStart =
  | { ok: true; path: string; signedUrl: string }
  | { ok: false; error: string };

// Step 1 of adding a gem: a one-time link to upload its photo straight to
// storage (Vercel only accepts small requests, so photos don't come through
// here). The link only works for one spot, inside this business's folder.
export async function startPhotoUpload(): Promise<UploadStart> {
  const business = await requireApprovedBusiness();
  if (!business) {
    return {
      ok: false,
      error: "You can add gems once GEMS has approved your application.",
    };
  }
  if (business.count >= MAX_PRODUCTS) {
    return {
      ok: false,
      error: `Your catalog is full (${MAX_PRODUCTS} gems). Remove one to add another.`,
    };
  }
  const path = `${business.id}/${crypto.randomUUID()}.jpg`;
  const { data, error } = await db()
    .storage.from(PHOTO_BUCKET)
    .createSignedUploadUrl(path);
  if (error || !data) {
    console.error("Making an upload link failed:", error);
    return {
      ok: false,
      error: "We couldn't start the upload. Please try again.",
    };
  }
  return { ok: true, path, signedUrl: data.signedUrl };
}

const NewGem = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.enum(CATEGORIES),
  description: z.string().trim().max(500),
  priceCad: z.number().min(0).max(100000),
  tags: z.array(z.enum(PRODUCT_TAG_IDS)).max(PRODUCT_TAG_IDS.length),
  photoPath: z.string().max(200),
});

export type AddGemResult = { ok: true } | { ok: false; error: string };

// Step 2 of adding a gem: once its photo is uploaded, save its details.
export async function addGem(input: unknown): Promise<AddGemResult> {
  const business = await requireApprovedBusiness();
  if (!business) {
    return {
      ok: false,
      error: "You can add gems once GEMS has approved your application.",
    };
  }
  if (business.count >= MAX_PRODUCTS) {
    return { ok: false, error: `Your catalog is full (${MAX_PRODUCTS} gems).` };
  }
  const parsed = NewGem.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        "Some answers are missing or too long. Please check and try again.",
    };
  }
  const gem = parsed.data;

  // The photo must be in THIS business's folder, and must really have arrived.
  const fileName = gem.photoPath.slice(business.id.length + 1);
  const pathIsTheirs =
    gem.photoPath.startsWith(`${business.id}/`) &&
    /^[0-9a-f-]{36}\.jpg$/.test(fileName);
  const supabase = db();
  const { data: files } = pathIsTheirs
    ? await supabase.storage
        .from(PHOTO_BUCKET)
        .list(business.id, { search: fileName })
    : { data: null };
  if (!files?.some((f) => f.name === fileName)) {
    return {
      ok: false,
      error: "Your photo didn't upload. Please try adding this gem again.",
    };
  }

  const { error } = await supabase.from("products").insert({
    business_id: business.id,
    name: gem.name,
    category: gem.category,
    description: gem.description || null,
    price_cad: Math.round(gem.priceCad * 100) / 100,
    photo_path: gem.photoPath,
    tags: [...new Set(gem.tags)], // "new Set" removes repeats
  });
  if (error) {
    console.error("Saving a gem failed:", error);
    await supabase.storage.from(PHOTO_BUCKET).remove([gem.photoPath]);
    return { ok: false, error: "We couldn't save this gem. Please try again." };
  }
  revalidatePath("/account");
  revalidatePath(`/shops/${business.slug}`);
  return { ok: true };
}

// Removes one gem and its photo. Owners can do this whatever their status.
export async function removeGem(form: FormData) {
  const user = await requireOwner();
  const productId = z.uuid().safeParse(form.get("productId"));
  if (!productId.success) return;
  const supabase = db();
  const { data: business } = await supabase
    .from("businesses")
    .select("id, slug")
    .eq("owner_user_id", user.id)
    .maybeSingle();
  if (!business) return;
  // Only delete it if it belongs to THEIR business.
  const { data: removed, error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId.data)
    .eq("business_id", business.id)
    .select("photo_path");
  if (error) throw error;
  const photos = (removed ?? [])
    .map((p) => p.photo_path as string | null)
    .filter((p): p is string => Boolean(p));
  if (photos.length > 0) {
    await supabase.storage.from(PHOTO_BUCKET).remove(photos);
  }
  revalidatePath("/account");
  revalidatePath(`/shops/${business.slug}`);
}
