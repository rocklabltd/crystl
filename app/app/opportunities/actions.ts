"use server";

import { redirect } from "next/navigation";

import { deleteOpportunityAction } from "./[id]/actions";
import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseActionClient } from "@/lib/supabase/server";
import { opportunityWorkflowSchema } from "@/lib/validators/structured-requirement";

async function createOpportunityRefCode(
  supabase: Awaited<ReturnType<typeof createSupabaseActionClient>>,
  workspaceId: string
) {
  const { data, error } = await supabase.rpc("generate_workspace_ref_code", {
    target_workspace_id: workspaceId,
  });

  if (error || !data) {
    console.error("Opportunity ref generation error:", error);
    throw new Error("opportunity_ref_generation_failed");
  }

  return data;
}

export async function createManualOpportunityAction(formData: FormData) {
  const { workspace, user, membership } = await requireWorkspaceContext();

  if (membership.role === "viewer") {
    redirect("/app/opportunities?error=forbidden");
  }

  const title = String(formData.get("title") ?? "").trim();
  const stage = String(formData.get("stage") ?? "new").trim();
  const contactId = String(formData.get("contact_id") ?? "").trim();
  const rawDealAmount = String(formData.get("deal_amount") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const internalNotes = String(formData.get("internal_notes") ?? "").trim();
  const dealAmount = rawDealAmount ? Number(rawDealAmount) : null;

  const parsed = opportunityWorkflowSchema.safeParse({
    stage,
    outcome_reason: undefined,
  });

  if (!title || !parsed.success || (rawDealAmount && !Number.isFinite(dealAmount))) {
    redirect("/app/opportunities/new?error=validation");
  }

  const supabase = await createSupabaseActionClient();
  let refCode: string;

  try {
    refCode = await createOpportunityRefCode(supabase, workspace.id);
  } catch (error) {
    console.error(error);
    redirect("/app/opportunities/new?error=save");
  }

  const { data, error } = await supabase
    .from("opportunities")
    .insert({
      workspace_id: workspace.id,
      contact_id: contactId || null,
      ref_code: refCode,
      title,
      stage: parsed.data.stage,
      deal_amount: dealAmount,
      priority: "normal",
      summary: summary || "Opportunity created manually",
      internal_notes: internalNotes || null,
      owner_user_id: user.id,
      closed_at:
        parsed.data.stage === "won" || parsed.data.stage === "lost"
          ? new Date().toISOString()
          : null,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Create opportunity error:", error);
    redirect("/app/opportunities/new?error=save");
  }

  await supabase.from("activity_logs").insert({
    workspace_id: workspace.id,
    opportunity_id: data.id,
    user_id: user.id,
    activity_type: "opportunity_created",
    activity_text: "Opportunity created manually",
    metadata_json: {
      ref_code: refCode,
      source: "manual",
    },
  });

  redirect(`/app/opportunities/${data.id}?saved=workflow`);
}

export async function updateOpportunityStageFromDashboardAction(formData: FormData) {
  const { workspace, user, membership } = await requireWorkspaceContext();

  if (membership.role === "viewer") {
    redirect("/app/opportunities?error=forbidden");
  }

  const opportunityId = String(formData.get("opportunity_id") || "").trim();
  const returnTo = String(formData.get("return_to") || "/app/opportunities").trim();

  if (!opportunityId) {
    redirect("/app/opportunities?error=validation");
  }

  const parsed = opportunityWorkflowSchema.safeParse({
    stage: formData.get("stage"),
    outcome_reason: formData.get("outcome_reason") ?? undefined,
  });

  if (!parsed.success) {
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}error=validation`);
  }

  const normalizedOutcomeReason =
    parsed.data.stage === "won" || parsed.data.stage === "lost"
      ? parsed.data.outcome_reason || null
      : null;

  const supabase = await createSupabaseActionClient();
  const { data: opportunity, error: loadError } = await supabase
    .from("opportunities")
    .select("id, stage")
    .eq("id", opportunityId)
    .eq("workspace_id", workspace.id)
    .single();

  if (loadError || !opportunity) {
    redirect("/app/opportunities?error=not-found");
  }

  const stageChanged = opportunity.stage !== parsed.data.stage;

  const { error } = await supabase
    .from("opportunities")
    .update({
      stage: parsed.data.stage,
      outcome_reason: normalizedOutcomeReason,
      closed_at:
        parsed.data.stage === "won" || parsed.data.stage === "lost"
          ? new Date().toISOString()
          : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", opportunityId)
    .eq("workspace_id", workspace.id);

  if (error) {
    console.error("Dashboard opportunity stage update error:", error);
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}error=save`);
  }

  const activityParts = [] as string[];
  if (stageChanged) {
    activityParts.push(`stage changed to ${parsed.data.stage.replaceAll("_", " ")}`);
  }
  if ((parsed.data.stage === "won" || parsed.data.stage === "lost") && normalizedOutcomeReason) {
    activityParts.push(`outcome noted: ${normalizedOutcomeReason}`);
  }

  await supabase.from("activity_logs").insert({
    workspace_id: workspace.id,
    opportunity_id: opportunityId,
    user_id: user.id,
    activity_type: "opportunity_stage_updated",
    activity_text: activityParts.length
      ? `Opportunity updated - ${activityParts.join(", ")}`
      : "Opportunity workflow updated",
    metadata_json: {
      stage: parsed.data.stage,
      outcome_reason: normalizedOutcomeReason,
      source: "dashboard",
    },
  });

  redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}saved=stage`);
}

export async function deleteOpportunityFromDashboardAction(opportunityId: string) {
  if (!opportunityId) {
    redirect("/app/opportunities?error=validation");
  }

  await deleteOpportunityAction(opportunityId);
}

export async function saveOpportunityNotesFromDashboardAction(formData: FormData) {
  const { workspace, user, membership } = await requireWorkspaceContext();

  if (membership.role === "viewer") {
    redirect("/app/opportunities?error=forbidden");
  }

  const opportunityId = String(formData.get("opportunity_id") || "").trim();
  const returnTo = String(formData.get("return_to") || "/app/opportunities").trim();
  const internalNotes = String(formData.get("internal_notes") ?? "").trim();

  if (!opportunityId) {
    redirect("/app/opportunities?error=validation");
  }

  const supabase = await createSupabaseActionClient();
  const { error } = await supabase
    .from("opportunities")
    .update({
      internal_notes: internalNotes || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", opportunityId)
    .eq("workspace_id", workspace.id);

  if (error) {
    console.error("Dashboard opportunity notes update error:", error);
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}error=save_notes`);
  }

  await supabase.from("activity_logs").insert({
    workspace_id: workspace.id,
    opportunity_id: opportunityId,
    user_id: user.id,
    activity_type: "opportunity_notes_updated",
    activity_text: internalNotes ? "Internal notes updated" : "Internal notes cleared",
    metadata_json: {
      has_notes: Boolean(internalNotes),
      source: "dashboard",
    },
  });

  redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}saved=notes`);
}
