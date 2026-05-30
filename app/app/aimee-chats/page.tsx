import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import { AimeeChatsTable } from "./AimeeChatsTable";

type AimeeChatRecord = {
  created_at: string;
  draft_json: Record<string, string>;
  id: string;
  jumped_to_email_at: string | null;
  last_message_preview: string | null;
  ref_code: string | null;
  session_key: string;
  status: "active" | "jumped_to_email" | "submitted_enquiry";
  submitted_at: string | null;
  transcript_json: Array<{ content: string; role: "assistant" | "user" }>;
  updated_at: string;
};

export default async function AimeeChatsPage() {
  const { workspace } = await requireWorkspaceContext();
  const supabase = await createSupabaseServerComponentClient();

  const { data } = await supabase
    .from("aimee_chats")
    .select("id, session_key, status, transcript_json, draft_json, last_message_preview, ref_code, jumped_to_email_at, submitted_at, created_at, updated_at")
    .eq("workspace_id", workspace.id)
    .order("updated_at", { ascending: false });

  const chats = (data ?? []) as AimeeChatRecord[];

  return (
    <div>
      <div className="border-b border-black/8 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">
          Aimee chats
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950">Aimee chat review</h1>
        <p className="mt-2 text-neutral-600">
          Review conversations from the Supplement Lab assistant, including chats that moved over
          to email.
        </p>
      </div>

      <AimeeChatsTable chats={chats} />
    </div>
  );
}
