// SERVER CODE: receives a business's APPLICATION from the /join form.
// It does two things:
//   1. Creates the owner's GEMS login (their email and the password they chose).
//   2. Saves the application as "pending". Nothing appears on the site, and the
//      owner can't add products, until the GEMS admin approves it.
// We never trust what the browser sends: every field is checked again here, and
// applicants can't set things like "approved" or "verified".

import * as z from "zod/v4";
import {
  MIN_PASSWORD_LENGTH,
  NEIGHBOURHOODS,
  OTHER_NEIGHBOURHOOD,
} from "@/data/listingOptions";
import { BUSINESS_TAG_IDS } from "@/data/tags";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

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

const Application = z.object({
  // The owner's login
  email: z.email().max(200),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(72),
  // The business
  businessName: requiredText(120),
  address: requiredText(300),
  neighbourhood: z.string().refine((n) => neighbourhoodNames.includes(n)),
  website: websiteField,
  instagram: instagramField,
  // Their story: helps GEMS verify the filters, and is shown on their page
  summary: requiredText(1000),
  origin: requiredText(1000),
  purpose: requiredText(1000),
  // Only tags from our list are accepted (see src/data/tags.ts).
  businessTags: z.array(z.enum(BUSINESS_TAG_IDS)).max(BUSINESS_TAG_IDS.length),
  certifications: optionalText(300),
  // Private contact details
  ownerName: requiredText(120),
  contactPhone: optionalText(40),
  agreed: z.literal(true),
});

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

// Turns "Clay & Kiln Studio!" into "clay-kiln-studio", for the page address.
function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // drop accents: "café" -> "cafe"
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
  return slug || "shop";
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
    return Response.json({ ok: true });
  }

  const parsed = Application.safeParse(raw);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) =>
      String(i.path[0] ?? i.message),
    );
    const messages = parsed.error.issues.map((i) => i.message);
    return errorResponse(
      problems.includes("password")
        ? `Please choose a password with at least ${MIN_PASSWORD_LENGTH} characters.`
        : problems.includes("email")
          ? "That email address doesn't look right."
          : messages.includes("instagram")
            ? "That Instagram handle doesn't look right. Try something like @myshop."
            : messages.includes("website")
              ? "That website address doesn't look right. Try something like myshop.ca, or leave it blank."
              : "Some answers are missing or too long. Please check the form and try again.",
      400,
    );
  }
  const application = parsed.data;
  // Every business needs an Instagram, a website, or both, so GEMS can check
  // it's real.
  if (!application.instagram && !application.website) {
    return errorResponse(
      "Please add your Instagram, your website, or both.",
      400,
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return errorResponse(
      "Applications aren't open yet. Please try again later.",
      503,
    );
  }

  // 2. Create the owner's login. Public sign-ups are switched off in Supabase,
  //    so only this server (with the secret key) can create logins.
  //    "email_confirm" skips the confirmation email (GEMS doesn't send email yet).
  const { data: created, error: userError } =
    await supabase.auth.admin.createUser({
      email: application.email,
      password: application.password,
      email_confirm: true,
    });
  if (userError || !created.user) {
    const alreadyExists =
      userError?.code === "email_exists" ||
      userError?.code === "user_already_exists" ||
      /already (been )?registered|already exists/i.test(
        userError?.message ?? "",
      );
    if (alreadyExists) {
      return errorResponse(
        "There's already a GEMS account with that email. Log in at /account to see your application, or use a different email.",
        409,
      );
    }
    if (userError?.code === "weak_password") {
      return errorResponse(
        "That password is too easy to guess. Please choose a stronger one.",
        400,
      );
    }
    console.error("Creating login failed:", userError);
    return errorResponse(
      "We couldn't create your account. Please try again later.",
      502,
    );
  }
  const userId = created.user.id;

  // 3. Save the application. Its status starts as "pending" (set by the
  //    database). The page address gets a few random letters if the name is
  //    already taken.
  const area = NEIGHBOURHOODS.find((n) => n.name === application.neighbourhood);
  const baseSlug = slugify(application.businessName);
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
    const { error } = await supabase.from("businesses").insert({
      owner_user_id: userId,
      slug,
      name: application.businessName,
      description: application.summary,
      origin: application.origin,
      purpose: application.purpose,
      address: application.address,
      neighbourhood: application.neighbourhood,
      latitude: area?.latitude ?? null,
      longitude: area?.longitude ?? null,
      website: application.website,
      instagram: application.instagram,
      owner_name: application.ownerName,
      contact_email: created.user.email ?? application.email,
      contact_phone: application.contactPhone || null,
      tags: [...new Set(application.businessTags)], // "new Set" removes repeats
      certifications: application.certifications || null,
    });
    if (!error) return Response.json({ ok: true });
    // 23505 = "already taken". Try another page address.
    if (error.code === "23505" && error.message.includes("slug")) continue;
    console.error("Saving application failed:", error);
    break;
  }

  // Saving failed: remove the login too, so they can simply try again.
  await supabase.auth.admin.deleteUser(userId);
  return errorResponse(
    "We couldn't save your application. Please try again later.",
    502,
  );
}
