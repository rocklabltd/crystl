'use server'

import { redirect } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { pollInboundMailbox } from "@/lib/inbound-email-poller";

export async function checkInboundMailboxAction() {
  const { membership } = await requireWorkspaceContext();

  if (membership.role === "viewer") {
    redirect("/app/requests?error=forbidden");
  }

  let result: Awaited<ReturnType<typeof pollInboundMailbox>>;

  try {
    result = await pollInboundMailbox();
  } catch (error) {
    console.error("Manual inbound mailbox poll failed:", error);

    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("missing_env:")) {
      redirect("/app/requests?error=mailbox_config");
    }

    redirect("/app/requests?error=mailbox_poll");
  }

  const createdCount = result.created.length;

  if (createdCount === 0) {
    redirect(`/app/requests?saved=poll_none&scanned=${result.scanned}`);
  }

  redirect(`/app/requests?saved=poll&created=${createdCount}&scanned=${result.scanned}`);
}
