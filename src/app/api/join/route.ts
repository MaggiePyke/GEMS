// SERVER CODE: receives a business sign-up from the /join form and saves it.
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
import { getSupabaseAdmin, PHOTO_BUCKET } from "@/lib/supabaseAdmin";

export const maxDuration = 60;

// Photos are shrunk in the browser first, so each should be well under this.
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const optionalText = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => z.string().trim().min(1).max(max);

// Accepts "myshop.ca" as well as "https://myshop.ca". Empty is fine.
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
  ownerName: requiredText(120),
  contactEmail: z.email().max(200),
  contactPhone: optionalText(40),
  blackOwned: z.boolean(),
  ecoCertified: z.boolean(),
  ecoCertification: optionalText(200),
  agreed: z.literal(true),
  products: z
    .array(
      z.object({
        name: requiredText(120),
        category: z.enum(CATEGORIES),
        description: optionalText(500),
        priceCad: z.number().min(0).max(100000),
      }),
    )
    .min(1)
    .max(MAX_PRODUCTS),
});

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  // 1. Read the form. The text answers arrive as one JSON "details" field,
  //    and each product photo as its own file ("photo-0", "photo-1", ...).
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse("We couldn't read that form. Please try again.", 400);
  }

  // A hidden "trap" field that people never see, but spam robots fill in.
  // Pretend it worked, so robots don't learn to avoid it.
  if (String(form.get("company_fax") ?? "") !== "") {
    return Response.json({ ok: true });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("details") ?? ""));
  } catch {
    return errorResponse("We couldn't read that form. Please try again.", 400);
  }
  const parsed = SignUp.safeParse(raw);
  if (!parsed.success) {
    const badWebsite = parsed.error.issues.some((i) => i.message === "website");
    return errorResponse(
      badWebsite
        ? "That website address doesn't look right. Try something like myshop.ca, or leave it blank."
        : "Some answers are missing or too long. Please check the form and try again.",
      400,
    );
  }
  const signUp = parsed.data;
  if (signUp.ecoCertified && signUp.ecoCertification === "") {
    return errorResponse(
      "Please tell us which eco certification your business has.",
      400,
    );
  }

  // 2. Check the photos. Every product needs one: it shows the business really
  //    sells it, and gives shoppers something to look at.
  const photos: File[] = [];
  for (const [i, product] of signUp.products.entries()) {
    const photo = form.get(`photo-${i}`);
    if (!(photo instanceof File) || photo.size === 0) {
      return errorResponse(`Please add a photo for "${product.name}".`, 400);
    }
    if (!PHOTO_TYPES.includes(photo.type)) {
      return errorResponse(
        `The photo for "${product.name}" didn't upload properly. Please choose it again.`,
        400,
      );
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return errorResponse(
        `The photo for "${product.name}" is too large. Please choose a smaller one.`,
        413,
      );
    }
    photos.push(photo);
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return errorResponse(
      "Sign-ups aren't open yet. Please try again later.",
      503,
    );
  }

  // 3. Save the business. Its status starts as "pending" (set by the database).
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
      owner_name: signUp.ownerName,
      contact_email: signUp.contactEmail,
      contact_phone: signUp.contactPhone || null,
      black_owned: signUp.blackOwned,
      eco_certified: signUp.ecoCertified,
      eco_certification: signUp.ecoCertified ? signUp.ecoCertification : null,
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

  // 4. Upload the photos and save the products. If anything fails, undo it all,
  //    so we never keep a half-saved sign-up.
  const uploadedPaths: string[] = [];
  try {
    const productRows = [];
    for (const [i, product] of signUp.products.entries()) {
      const photo = photos[i];
      const extension = photo.type.split("/")[1].replace("jpeg", "jpg");
      const photoPath = `${business.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(photoPath, photo, { contentType: photo.type });
      if (error) throw error;
      uploadedPaths.push(photoPath);
      productRows.push({
        business_id: business.id,
        name: product.name,
        category: product.category,
        description: product.description || null,
        price_cad: Math.round(product.priceCad * 100) / 100,
        photo_path: photoPath,
      });
    }

    const { error } = await supabase.from("products").insert(productRows);
    if (error) throw error;
  } catch (error) {
    console.error("Saving products failed:", error);
    if (uploadedPaths.length > 0) {
      await supabase.storage.from(PHOTO_BUCKET).remove(uploadedPaths);
    }
    // Deleting the business also deletes any of its products (see schema.sql).
    await supabase.from("businesses").delete().eq("id", business.id);
    return errorResponse(
      "We couldn't save your products. Please try again later.",
      502,
    );
  }

  return Response.json({ ok: true });
}
