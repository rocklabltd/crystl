'use server'

import { redirect } from "next/navigation";

import { requireWorkspaceContext, setActiveWorkspaceCookie } from "@/lib/auth";
import { createSupabaseActionClient } from "@/lib/supabase/server";

export async function setActiveWorkspaceAction(formData: FormData) {
  const { user } = await requireWorkspaceContext();
  const workspaceSlug = String(formData.get("workspace_slug") ?? "").trim();

  if (!workspaceSlug) {
    redirect("/app/dashboard");
  }

  const supabase = await createSupabaseActionClient();
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id);

  const workspaceIds = (membership ?? []).map((entry) => entry.workspace_id);
  if (workspaceIds.length === 0) {
    redirect("/app/no-workspace");
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("slug")
    .in("id", workspaceIds)
    .eq("slug", workspaceSlug)
    .maybeSingle();

  if (!workspace) {
    redirect("/app/dashboard");
  }

  await setActiveWorkspaceCookie(workspace.slug);

  redirect("/app/dashboard");
}
