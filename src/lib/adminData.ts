// SERVER-ONLY: reads businesses for the admin pages, with the secret key.
// Only call these after requireAdmin() (src/lib/adminAuth.ts).
import "server-only";
import type { TagId } from "@/data/tags";
import { getSupabaseAdmin, PHOTO_BUCKET } from "@/lib/supabaseAdmin";

export type BusinessStatus = "pending" | "approved" | "rejected";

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
  description: string | null;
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
  products: {
    id: string;
    name: string;
    category: string;
    description: string | null;
    price_cad: number;
    tags: TagId[];
    photo_path: string | null;
    photoUrl: string | null; // null if the photo never arrived in storage
  }[];
};

function db() {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase settings are missing");
  return supabase;
}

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
    .select(
      "*, products(id, name, category, description, price_cad, tags, photo_path, created_at)",
    )
    .eq("id", id)
    .order("created_at", { referencedTable: "products", ascending: true })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  // Which photos actually arrived? (An upload can fail after the sign-up is saved.)
  const { data: files } = await supabase.storage
    .from(PHOTO_BUCKET)
    .list(id, { limit: 1000 });
  const stored = new Set((files ?? []).map((f) => `${id}/${f.name}`));

  const products = (
    data.products as Omit<BusinessDetails["products"][number], "photoUrl">[]
  ).map((product) => ({
    ...product,
    photoUrl:
      product.photo_path && stored.has(product.photo_path)
        ? supabase.storage.from(PHOTO_BUCKET).getPublicUrl(product.photo_path)
            .data.publicUrl
        : null,
  }));
  return { ...(data as BusinessDetails), products };
}
