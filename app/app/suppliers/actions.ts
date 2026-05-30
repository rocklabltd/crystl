'use server'

import { redirect } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseActionClient } from "@/lib/supabase/server";
import { supplierDirectorySchema } from "@/lib/validators/structured-requirement";

async function requireEditableSuppliersPage() {
  const context = await requireWorkspaceContext();

  if (context.membership.role === "viewer") {
    redirect("/app/suppliers?error=forbidden");
  }

  const supabase = await createSupabaseActionClient();
  return { ...context, supabase };
}

export async function createSupplierAction(formData: FormData) {
  const { workspace, user, supabase } = await requireEditableSuppliersPage();

  const parsed = supplierDirectorySchema.safeParse({
    name: formData.get("name"),
    contact_name: formData.get("contact_name"),
    contact_method: formData.get("contact_method"),
    contact_value: formData.get("contact_value"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    redirect("/app/suppliers?error=validation");
  }

  const { error } = await supabase.from("suppliers").insert({
    workspace_id: workspace.id,
    name: parsed.data.name,
    contact_name: parsed.data.contact_name || null,
    contact_method: parsed.data.contact_method,
    contact_value: parsed.data.contact_value,
    notes: parsed.data.notes || null,
  });

  if (error) {
    console.error("Supplier create error:", error);
    redirect("/app/suppliers?error=save");
  }

  await supabase.from("activity_logs").insert({
    workspace_id: workspace.id,
    opportunity_id: null,
    user_id: user.id,
    activity_type: "supplier_created",
    activity_text: `Supplier created: ${parsed.data.name}`,
    metadata_json: { supplier_name: parsed.data.name, contact_method: parsed.data.contact_method },
  });

  redirect("/app/suppliers?saved=create");
}

export async function updateSupplierAction(supplierId: string, formData: FormData) {
  const { workspace, user, supabase } = await requireEditableSuppliersPage();

  const parsed = supplierDirectorySchema.safeParse({
    name: formData.get("name"),
    contact_name: formData.get("contact_name"),
    contact_method: formData.get("contact_method"),
    contact_value: formData.get("contact_value"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    redirect(`/app/suppliers?supplier=${supplierId}&error=validation`);
  }

  const { error } = await supabase
    .from("suppliers")
    .update({
      name: parsed.data.name,
      contact_name: parsed.data.contact_name || null,
      contact_method: parsed.data.contact_method,
      contact_value: parsed.data.contact_value,
      notes: parsed.data.notes || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", supplierId)
    .eq("workspace_id", workspace.id);

  if (error) {
    console.error("Supplier update error:", error);
    redirect(`/app/suppliers?supplier=${supplierId}&error=save`);
  }

  await supabase.from("activity_logs").insert({
    workspace_id: workspace.id,
    opportunity_id: null,
    user_id: user.id,
    activity_type: "supplier_updated",
    activity_text: `Supplier updated: ${parsed.data.name}`,
    metadata_json: { supplier_id: supplierId, contact_method: parsed.data.contact_method },
  });

  redirect(`/app/suppliers?supplier=${supplierId}&saved=update`);
}
