"use server";
// SERVER ACTIONS for the admin area. "use server" means these functions run on
// the server, even though buttons in the browser trigger them. Anyone could try
// to call them directly, so EVERY action checks the admin login first, and
// checks every value it receives.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod/v4";
import { TAGS, type TagId } from "@/data/tags";
import {
  createAuthClient,
  isAdminEmail,
  requireAdmin,
  supabaseAuthSettings,
} from "@/lib/auth";
import { getSupabaseAdmin, PHOTO_BUCKET } from "@/lib/supabaseAdmin";
import type { LoginState } from "@/components/LoginForm";

export async function logIn(
  _previous: LoginState,
  form: FormData,
): Promise<LoginState> {
  if (!supabaseAuthSettings()) {
    return { error: "Admin login isn't set up yet." };
  }
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) {
    return { error: "Please enter your email and password.", email };
  }

  const supabase = await createAuthClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  // Same message for a wrong email or a wrong password, so nobody can use this
  // page to find out which emails have accounts.
  if (error || !data.user) {
    return { error: "That email and password don't match.", email };
  }
  if (!isAdminEmail(data.user.email)) {
    await supabase.auth.signOut();
    return {
      error: "This account isn't allowed to use the admin area.",
      email,
    };
  }
  redirect("/admin");
}

export async function logOut() {
  if (supabaseAuthSettings()) {
    const supabase = await createAuthClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

const Review = z.object({
  businessId: z.uuid(),
  decision: z.enum(["approved", "rejected", "pending"]),
  verifiedTags: z.array(z.enum(TAGS.map((t) => t.id) as [TagId, ...TagId[]])),
  adminNotes: z.string().trim().max(2000),
});

// Approve, reject or move back to pending, and save which filters were checked.
export async function reviewBusiness(form: FormData) {
  await requireAdmin();
  const review = Review.safeParse({
    businessId: form.get("businessId"),
    decision: form.get("decision"),
    verifiedTags: form.getAll("verifiedTag"),
    adminNotes: String(form.get("adminNotes") ?? ""),
  });
  if (!review.success) throw new Error("Invalid review");
  const { businessId, decision, verifiedTags, adminNotes } = review.data;

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase settings are missing");
  const { error } = await supabase
    .from("businesses")
    .update({
      status: decision,
      verified_tags: [...new Set(verifiedTags)],
      admin_notes: adminNotes || null,
      reviewed_at: decision === "pending" ? null : new Date().toISOString(),
    })
    .eq("id", businessId);
  if (error) {
    console.error("Saving review failed:", error);
    throw new Error("Saving the review failed");
  }

  revalidatePath("/admin", "layout");
  redirect(`/admin?updated=${decision}`);
}

// Permanently delete a business, its products, its photos and its owner's login
// (so the same email can apply again later).
export async function deleteBusiness(form: FormData) {
  await requireAdmin();
  const businessId = z.uuid().safeParse(form.get("businessId"));
  if (!businessId.success) throw new Error("Invalid business");

  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase settings are missing");

  // Photos are kept in a folder named after the business.
  const { data: files } = await supabase.storage
    .from(PHOTO_BUCKET)
    .list(businessId.data, { limit: 1000 });
  if (files && files.length > 0) {
    await supabase.storage
      .from(PHOTO_BUCKET)
      .remove(files.map((f) => `${businessId.data}/${f.name}`));
  }
  // Deleting the business also deletes its products (see schema.sql).
  const { data: deleted, error } = await supabase
    .from("businesses")
    .delete()
    .eq("id", businessId.data)
    .select("owner_user_id");
  if (error) {
    console.error("Deleting business failed:", error);
    throw new Error("Deleting the business failed");
  }

  // Remove the owner's login too, but never an admin's.
  const ownerId = deleted?.[0]?.owner_user_id as string | null | undefined;
  if (ownerId) {
    const { data: owner } = await supabase.auth.admin.getUserById(ownerId);
    if (owner.user && !isAdminEmail(owner.user.email)) {
      const { error: userError } =
        await supabase.auth.admin.deleteUser(ownerId);
      if (userError) console.error("Deleting owner login failed:", userError);
    }
  }

  revalidatePath("/admin", "layout");
  redirect("/admin?updated=deleted");
}
