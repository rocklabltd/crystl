import { NextResponse } from "next/server";

import { upsertAimeeChat } from "@/lib/aimee-chat-store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type ChatMessage = {
  content: string;
  role: "assistant" | "user";
};

async function getWorkspaceId() {
  const supabase = createSupabaseAdminClient();
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("slug", "supplement-lab")
    .single();

  if (!workspace) {
    throw new Error("workspace_not_found");
  }

  return workspace.id;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      draft?: Record<string, string>;
      messages?: ChatMessage[];
      refCode?: string | null;
      sessionKey?: string;
    };

    if (!body.sessionKey?.trim()) {
      return NextResponse.json({ error: "No chat session key provided." }, { status: 400 });
    }

    const messages = Array.isArray(body.messages)
      ? body.messages.filter((message) => message?.content?.trim())
      : [];

    const workspaceId = await getWorkspaceId();

    await upsertAimeeChat({
      draft: body.draft ?? {},
      jumpedToEmailAt: new Date().toISOString(),
      lastMessagePreview:
        [...messages].reverse().find((message) => message.role === "user")?.content ||
        messages.at(-1)?.content ||
        "Jumped to email",
      refCode: body.refCode || null,
      sessionKey: body.sessionKey.trim(),
      status: "jumped_to_email",
      transcript: messages,
      workspaceId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Chat handoff route error:", error);
    return NextResponse.json(
      { error: "We could not save the chat handoff just now." },
      { status: 500 }
    );
  }
}
