"use server";

import { redirect } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseActionClient } from "@/lib/supabase/server";

export async function createContactAction(formData: FormData) {
  const { workspace, membership } = await requireWorkspaceContext();

  if (membership.role === "viewer") {
    redirect("/app/contacts?error=forbidden");
  }

  const firstName = String(formData.get("first_name") ?? "").trim();
  const lastName = String(formData.get("last_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const companyName = String(formData.get("company_name") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!firstName && !lastName && !companyName && !email) {
    redirect("/app/contacts/new?error=validation");
  }

  const supabase = await createSupabaseActionClient();
  const { data, error } = await supabase
    .from("contacts")
    .insert({
      workspace_id: workspace.id,
      first_name: firstName || null,
      last_name: lastName || null,
      email: email || null,
      phone: phone || null,
      company_name: companyName || null,
      country: country || null,
      notes: notes || null,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Create contact error:", error);
    redirect("/app/contacts/new?error=save");
  }

  redirect(`/app/contacts/${data.id}?saved=created`);
}
