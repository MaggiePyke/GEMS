// SERVER-ONLY: reads businesses for the admin pages, with the secret key.
// Only call these after requireAdmin() (src/lib/auth.ts).
import "server-only";
import type { TagId } from "@/data/tags";
import {
  db,
  PRODUCT_COLUMNS,
  withPhotoUrls,
  type BusinessStatus,
  type CatalogProduct,
} from "@/lib/catalog";

export type { BusinessStatus };

export type BusinessSummary = {
  id: string;
  name: string;
  neighbourhood: string;
  status: BusinessStatus;
  created_at: string;
  instagram: string | null;
  website: string | null;
  tags: TagId[];
  products: { count: number }[];
};

export type BusinessDetails = {
  id: string;
  name: string;
  slug: string;
  description: string | null; // the summary from the application
  origin: string | null;
  purpose: string | null;
  owner_user_id: string | null;
  address: string;
  neighbourhood: string;
  website: string | null;
  instagram: string | null;
  owner_name: string;
  contact_email: string;
  contact_phone: string | null;
  tags: TagId[];
  verified_tags: TagId[];
  certifications: string | null;
  status: BusinessStatus;
  admin_notes: string | null;
  created_at: string;
  reviewed_at: string | null;
  products: CatalogProduct[];
};

// Every business, newest first, with how many products each has.
export async function listBusinesses(): Promise<BusinessSummary[]> {
  const { data, error } = await db()
    .from("businesses")
    .select(
      "id, name, neighbourhood, status, created_at, instagram, website, tags, products(count)",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as BusinessSummary[];
}

// One business with all its details and products, or null if it doesn't exist.
export async function getBusiness(id: string): Promise<BusinessDetails | null> {
  const supabase = db();
  const { data, error } = await supabase
    .from("businesses")
    .select(`*, products(${PRODUCT_COLUMNS})`)
    .eq("id", id)
    .order("created_at", { referencedTable: "products", ascending: true })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const products = await withPhotoUrls(
    supabase,
    id,
    data.products as Omit<CatalogProduct, "photoUrl">[],
  );
  return { ...(data as BusinessDetails), products };
}
