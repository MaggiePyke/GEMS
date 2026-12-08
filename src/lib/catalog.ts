// SERVER-ONLY: reads businesses and their catalogs ("gems") with the secret key,
// for the public shop pages (/shops/...) and the owners' area (/account).
// Each function only returns what that page is allowed to show.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TagId } from "@/data/tags";
import { getSupabaseAdmin, PHOTO_BUCKET } from "@/lib/supabaseAdmin";

export type BusinessStatus = "pending" | "approved" | "rejected";

export type CatalogProduct = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price_cad: number;
  tags: TagId[];
  photo_path: string | null;
  photoUrl: string | null; // null if the photo never arrived in storage
};

export function db() {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase settings are missing");
  return supabase;
}

// The product columns every page reads.
export const PRODUCT_COLUMNS =
  "id, name, category, description, price_cad, tags, photo_path, created_at";

// Adds each product's photo link, but only if the photo really is in storage
// (an upload can fail, e.g. if the internet drops halfway).
export async function withPhotoUrls(
  supabase: SupabaseClient,
  businessId: string,
  products: Omit<CatalogProduct, "photoUrl">[],
): Promise<CatalogProduct[]> {
  const { data: files } = await supabase.storage
    .from(PHOTO_BUCKET)
    .list(businessId, { limit: 1000 });
  const stored = new Set((files ?? []).map((f) => `${businessId}/${f.name}`));
  return products.map((product) => ({
    ...product,
    photoUrl:
      product.photo_path && stored.has(product.photo_path)
        ? supabase.storage.from(PHOTO_BUCKET).getPublicUrl(product.photo_path)
            .data.publicUrl
        : null,
  }));
}

// What anyone can see on a shop page. No contact details here: those stay private.
export type PublicBusiness = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  origin: string | null;
  purpose: string | null;
  neighbourhood: string;
  website: string | null;
  instagram: string | null;
  tags: TagId[];
  verified_tags: TagId[];
  certifications: string | null;
  products: CatalogProduct[];
};

// An APPROVED business's page, or null (not found, pending or rejected all look
// the same to visitors).
export async function getPublicBusiness(
  slug: string,
): Promise<PublicBusiness | null> {
  const supabase = db();
  const { data, error } = await supabase
    .from("businesses")
    .select(
      `id, slug, name, description, origin, purpose, neighbourhood, website, instagram, tags, verified_tags, certifications, products(${PRODUCT_COLUMNS})`,
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .order("created_at", { referencedTable: "products", ascending: false })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const products = await withPhotoUrls(
    supabase,
    data.id,
    data.products as Omit<CatalogProduct, "photoUrl">[],
  );
  // Shoppers only see gems whose photo arrived.
  return {
    ...(data as Omit<PublicBusiness, "products">),
    products: products.filter((p) => p.photoUrl),
  };
}

// What an owner sees in their account.
export type OwnerBusiness = {
  id: string;
  slug: string;
  name: string;
  status: BusinessStatus;
  created_at: string;
  products: CatalogProduct[];
};

// The business belonging to this login, or null if they don't have one.
export async function getOwnerBusiness(
  userId: string,
): Promise<OwnerBusiness | null> {
  const supabase = db();
  const { data, error } = await supabase
    .from("businesses")
    .select(`id, slug, name, status, created_at, products(${PRODUCT_COLUMNS})`)
    .eq("owner_user_id", userId)
    .order("created_at", { referencedTable: "products", ascending: false })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const products = await withPhotoUrls(
    supabase,
    data.id,
    data.products as Omit<CatalogProduct, "photoUrl">[],
  );
  return { ...(data as Omit<OwnerBusiness, "products">), products };
}
