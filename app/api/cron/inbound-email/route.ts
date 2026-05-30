import { NextResponse } from "next/server";

import { pollInboundMailbox } from "@/lib/inbound-email-poller";

export const runtime = "nodejs";

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();

  if (!cronSecret) {
    return false;
  }

  const authHeader = request.headers.get("authorization") || "";
  return authHeader === `Bearer ${cronSecret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await pollInboundMailbox();

    return NextResponse.json({
      ok: true,
      created: result.created,
      scanned: result.scanned,
    });
  } catch (error) {
    console.error("Inbound email cron error:", error);
    return NextResponse.json(
      { error: "We could not poll the mailbox just now." },
      { status: 500 }
    );
  }
}
