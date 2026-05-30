import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type StoredChatMessage = {
  content: string;
  role: "assistant" | "user";
};

export async function upsertAimeeChat(options: {
  draft: Record<string, string>;
  enquiryRequestId?: string | null;
  jumpedToEmailAt?: string | null;
  lastMessagePreview?: string | null;
  refCode?: string | null;
  sessionKey: string;
  status: "active" | "jumped_to_email" | "submitted_enquiry";
  submittedAt?: string | null;
  transcript: StoredChatMessage[];
  workspaceId: string;
}) {
  const supabase = createSupabaseAdminClient();

  const { error } = await supabase.from("aimee_chats").upsert(
    {
      workspace_id: options.workspaceId,
      session_key: options.sessionKey,
      status: options.status,
      transcript_json: options.transcript,
      draft_json: options.draft,
      last_message_preview: options.lastMessagePreview || null,
      enquiry_request_id: options.enquiryRequestId || null,
      ref_code: options.refCode || null,
      jumped_to_email_at: options.jumpedToEmailAt || null,
      submitted_at: options.submittedAt || null,
    },
    {
      onConflict: "workspace_id,session_key",
    }
  );

  if (error) {
    throw new Error(`aimee_chat_upsert_failed:${error.message}`);
  }
}
