// SERVER CODE: receives a business sign-up from the /join form and saves it.
// Photos don't come through here (Vercel only accepts small requests). Instead,
// we reply with a one-time upload link per product, and the visitor's browser
// sends each photo straight to Supabase storage with it.
// Every new business is saved as "pending", so nothing appears on the site until
// the GEMS admin approves it. We never trust what the browser sends: every field
// is checked again here, and visitors can't set things like "approved" or "verified".

import * as z from "zod/v4";
import {
  CATEGORIES,
  MAX_PRODUCTS,
  NEIGHBOURHOODS,
  OTHER_NEIGHBOURHOOD,
} from "@/data/listingOptions";
import { BUSINESS_TAG_IDS, PRODUCT_TAG_IDS } from "@/data/tags";
import { getSupabaseAdmin, PHOTO_BUCKET } from "@/lib/supabaseAdmin";

export const maxDuration = 60;

const optionalText = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => z.string().trim().min(1).max(max);

// Optional website. Accepts "myshop.ca" as well as "https://myshop.ca".
const websiteField = optionalText(300).transform((value, ctx) => {
  if (value === "") return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) throw new Error("no dot");
    return url.toString();
  } catch {
    ctx.addIssue({ code: "custom", message: "website" });
    return z.NEVER;
  }
});

// Optional Instagram handle (but see the "at least one" rule below).
// Accepts "@myshop", "myshop" or a link like "instagram.com/myshop", and keeps
// just the handle ("myshop"). Instagram handles are up to 30 letters, numbers,
// full stops and underscores.
const instagramField = optionalText(200).transform((value, ctx) => {
  if (value === "") return null;
  const handle = value
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, ""); // drop anything after the handle in a link
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    ctx.addIssue({ code: "custom", message: "instagram" });
    return z.NEVER;
  }
  return handle;
});

const neighbourhoodNames: string[] = [
  ...NEIGHBOURHOODS.map((n) => n.name),
  OTHER_NEIGHBOURHOOD,
];

const SignUp = z.object({
  businessName: requiredText(120),
  description: optionalText(1000),
  address: requiredText(300),
  neighbourhood: z.string().refine((n) => neighbourhoodNames.includes(n)),
  website: websiteField,
  instagram: instagramField,
  ownerName: requiredText(120),
  contactEmail: z.email().max(200),
  contactPhone: optionalText(40),
  // Only tags from our list are accepted (see src/data/tags.ts).
  businessTags: z.array(z.enum(BUSINESS_TAG_IDS)).max(BUSINESS_TAG_IDS.length),
  certifications: optionalText(300),
  agreed: z.literal(true),
  products: z
    .array(
      z.object({
        name: requiredText(120),
        category: z.enum(CATEGORIES),
        description: optionalText(500),
        priceCad: z.number().min(0).max(100000),
        tags: z.array(z.enum(PRODUCT_TAG_IDS)).max(PRODUCT_TAG_IDS.length),
      }),
    )
    .min(1)
    .max(MAX_PRODUCTS),
});

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  // 1. Read and check the answers.
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse("We couldn't read that form. Please try again.", 400);
  }

  // A hidden "trap" field that people never see, but spam robots fill in.
  // Pretend it worked, so robots don't learn to avoid it.
  const trap = (raw as { company_fax?: unknown } | null)?.company_fax;
  if (typeof trap === "string" && trap !== "") {
    return Response.json({ ok: true, uploads: [] });
  }

  const parsed = SignUp.safeParse(raw);
  if (!parsed.success) {
    const messages = parsed.error.issues.map((i) => i.message);
    return errorResponse(
      messages.includes("instagram")
        ? "That Instagram handle doesn't look right. Try something like @myshop."
        : messages.includes("website")
          ? "That website address doesn't look right. Try something like myshop.ca, or leave it blank."
          : "Some answers are missing or too long. Please check the form and try again.",
      400,
    );
  }
  const signUp = parsed.data;
  // Every business needs an Instagram, a website, or both, so GEMS can check
  // it's real.
  if (!signUp.instagram && !signUp.website) {
    return errorResponse(
      "Please add your Instagram, your website, or both.",
      400,
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return errorResponse(
      "Sign-ups aren't open yet. Please try again later.",
      503,
    );
  }

  // 2. Save the business. Its status starts as "pending" (set by the database).
  const area = NEIGHBOURHOODS.find((n) => n.name === signUp.neighbourhood);
  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .insert({
      name: signUp.businessName,
      description: signUp.description || null,
      address: signUp.address,
      neighbourhood: signUp.neighbourhood,
      latitude: area?.latitude ?? null,
      longitude: area?.longitude ?? null,
      website: signUp.website,
      instagram: signUp.instagram,
      owner_name: signUp.ownerName,
      contact_email: signUp.contactEmail,
      contact_phone: signUp.contactPhone || null,
      tags: [...new Set(signUp.businessTags)], // "new Set" removes repeats
      certifications: signUp.certifications || null,
    })
    .select("id")
    .single();

  if (businessError || !business) {
    console.error("Saving business failed:", businessError);
    return errorResponse(
      "We couldn't save your sign-up. Please try again later.",
      502,
    );
  }

  // 3. For each product, pick where its photo will be stored and make a
  //    one-time upload link for exactly that spot (valid for 2 hours, and the
  //    storage area only accepts JPG/PNG/WebP photos up to 5 MB). Then save the
  //    products. If anything fails, undo it all, so we never keep half a sign-up.
  try {
    const uploads: { signedUrl: string }[] = [];
    const productRows = [];
    for (const product of signUp.products) {
      const photoPath = `${business.id}/${crypto.randomUUID()}.jpg`;
      const { data, error } = await supabase.storage
        .from(PHOTO_BUCKET)
        .createSignedUploadUrl(photoPath);
      if (error || !data) throw error ?? new Error("No upload link");
      uploads.push({ signedUrl: data.signedUrl });
      productRows.push({
        business_id: business.id,
        name: product.name,
        category: product.category,
        description: product.description || null,
        price_cad: Math.round(product.priceCad * 100) / 100,
        photo_path: photoPath,
        tags: [...new Set(product.tags)],
      });
    }

    const { error } = await supabase.from("products").insert(productRows);
    if (error) throw error;

    // In the same order as the products the browser sent.
    return Response.json({ ok: true, uploads });
  } catch (error) {
    console.error("Saving products failed:", error);
    // Deleting the business also deletes any of its products (see schema.sql).
    await supabase.from("businesses").delete().eq("id", business.id);
    return errorResponse(
      "We couldn't save your catalog. Please try again later.",
      502,
    );
  }
}
