import "server-only";

import { sendAdminEnquiryNotification } from "@/lib/admin-enquiry-notifications";
import { sendCustomerEnquiryConfirmation } from "@/lib/admin-enquiry-notifications";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type PublicEnquiryPayload = Record<string, string>;

function splitFullName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return { firstName: "", lastName: "" };
  }

  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

export async function createPublicEnquiryFromPayload(options: {
  formId?: string | null;
  payload: PublicEnquiryPayload;
  source: string;
  workspaceBrand?: string;
  workspaceSlug?: string;
  workspaceId: string;
}) {
  const supabase = createSupabaseAdminClient();
  const payload = options.payload;
  const { firstName, lastName } = splitFullName(payload.full_name ?? "");

  const { data: contactId, error: contactError } = await supabase.rpc(
    "handle_contact_upsert",
    {
      p_workspace_id: options.workspaceId,
      p_first_name: firstName,
      p_last_name: lastName,
      p_email: payload.email ?? "",
      p_phone: payload.phone ?? "",
      p_company_name: payload.brand_or_company_name ?? "",
      p_country: payload.country ?? "",
    }
  );

  if (contactError || !contactId) {
    throw new Error(`contact_upsert_failed:${contactError?.message || "unknown"}`);
  }

  const requestId = crypto.randomUUID();
  const { error: requestError } = await supabase.from("requests").insert({
    id: requestId,
    workspace_id: options.workspaceId,
    form_template_id: options.formId || null,
    contact_id: contactId,
    source: options.source,
    status: "submitted",
    raw_payload_json: payload,
  });

  if (requestError) {
    throw new Error(`request_insert_failed:${requestError.message}`);
  }

  const { data: opportunity } = await supabase
    .from("opportunities")
    .select("id, ref_code, title")
    .eq("request_id", requestId)
    .maybeSingle();

  if (options.workspaceBrand && options.workspaceSlug) {
    try {
      await sendAdminEnquiryNotification({
        payload,
        requestId,
        source: options.source,
        workspaceBrand: options.workspaceBrand,
        workspaceId: options.workspaceId,
        workspaceSlug: options.workspaceSlug,
      });
    } catch (notificationError) {
      console.error("Admin enquiry notification error:", notificationError);
    }

    try {
      await sendCustomerEnquiryConfirmation({
        payload,
        requestId,
        workspaceBrand: options.workspaceBrand,
        workspaceId: options.workspaceId,
      });
    } catch (notificationError) {
      console.error("Customer enquiry confirmation error:", notificationError);
    }
  }

  return {
    requestId,
    opportunityId: opportunity?.id ?? null,
    refCode: opportunity?.ref_code ?? null,
    title: opportunity?.title ?? null,
  };
}
