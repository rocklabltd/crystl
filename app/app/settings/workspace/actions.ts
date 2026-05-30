'use server'

import { redirect } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseActionClient } from "@/lib/supabase/server";
import { workspaceSettingsSchema } from "@/lib/validators/settings";

export async function updateWorkspaceSettingsAction(formData: FormData) {
  const { workspace, membership } = await requireWorkspaceContext();

  if (membership.role !== "owner") {
    redirect("/app/settings?error=forbidden");
  }

  const parsed = workspaceSettingsSchema.safeParse({
    name: formData.get("name"),
    brand_name: formData.get("brand_name"),
    default_currency: formData.get("default_currency"),
    quote_prefix: formData.get("quote_prefix"),
    assistant_name: formData.get("assistant_name"),
    public_phone: formData.get("public_phone"),
    public_email: String(formData.get("public_email") ?? "").trim(),
    public_postal_address: formData.get("public_postal_address"),
    admin_notification_email: String(formData.get("admin_notification_email") ?? "").trim(),
    inbound_email_poll_hour: formData.get("inbound_email_poll_hour"),
    primary_colour: String(formData.get("primary_colour") ?? "").trim(),
    logo_url: String(formData.get("logo_url") ?? "").trim(),
  });

  if (!parsed.success) {
    redirect("/app/settings?error=validation");
  }

  const supabase = await createSupabaseActionClient();
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      brand_name: parsed.data.brand_name || null,
      default_currency: parsed.data.default_currency,
      quote_prefix: parsed.data.quote_prefix,
      assistant_name: parsed.data.assistant_name || null,
      public_phone: parsed.data.public_phone || null,
      public_email: parsed.data.public_email || null,
      public_postal_address: parsed.data.public_postal_address || null,
      admin_notification_email: parsed.data.admin_notification_email || null,
      inbound_email_poll_hour: parsed.data.inbound_email_poll_hour,
      primary_colour: parsed.data.primary_colour || null,
      logo_url: parsed.data.logo_url || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", workspace.id);

  if (error) {
    console.error("Workspace settings update error:", error);
    redirect("/app/settings?error=save");
  }

  redirect("/app/settings?saved=workspace");
}
