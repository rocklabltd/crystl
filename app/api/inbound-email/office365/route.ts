import { NextResponse } from "next/server";

import { createInboundEmailEnquiry, type InboundEmailPayload } from "@/lib/inbound-email";

export const runtime = "nodejs";

function isAuthorized(request: Request) {
  const configuredSecret = process.env.INBOUND_EMAIL_WEBHOOK_SECRET?.trim();

  if (!configuredSecret) {
    return false;
  }

  const authHeader = request.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerSecret = request.headers.get("x-crystl-webhook-secret")?.trim() || "";

  return bearerToken === configuredSecret || headerSecret === configuredSecret;
}

function normalizeBody(body: unknown): InboundEmailPayload | null {
  if (!body || typeof body !== "object") {
    return null;
  }

  const record = body as Record<string, unknown>;
  const fromRecord =
    typeof record.from === "object" && record.from
      ? (record.from as Record<string, unknown>)
      : null;

  const fromEmail =
    typeof fromRecord?.email === "string"
      ? fromRecord.email
      : typeof record.fromEmail === "string"
        ? record.fromEmail
        : "";

  if (!fromEmail.trim()) {
    return null;
  }

  return {
    bodyHtml: typeof record.bodyHtml === "string" ? record.bodyHtml : undefined,
    bodyText:
      typeof record.bodyText === "string"
        ? record.bodyText
        : typeof record.body === "string"
          ? record.body
          : undefined,
    conversationId: typeof record.conversationId === "string" ? record.conversationId : undefined,
    from: {
      email: fromEmail.trim(),
      name:
        typeof fromRecord?.name === "string"
          ? fromRecord.name
          : typeof record.fromName === "string"
            ? record.fromName
            : undefined,
    },
    mailbox: typeof record.mailbox === "string" ? record.mailbox : undefined,
    messageId:
      typeof record.messageId === "string"
        ? record.messageId
        : typeof record.internetMessageId === "string"
          ? record.internetMessageId
          : undefined,
    receivedAt:
      typeof record.receivedAt === "string"
        ? record.receivedAt
        : typeof record.dateTimeReceived === "string"
          ? record.dateTimeReceived
          : undefined,
    subject: typeof record.subject === "string" ? record.subject : undefined,
  };
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const normalized = normalizeBody(body);

    if (!normalized) {
      return NextResponse.json(
        { error: "Invalid payload. Expected sender email and email content." },
        { status: 400 }
      );
    }

    const enquiry = await createInboundEmailEnquiry(normalized);

    return NextResponse.json({
      ok: true,
      opportunityId: enquiry.opportunityId,
      refCode: enquiry.refCode,
      requestId: enquiry.requestId,
      title: enquiry.title,
    });
  } catch (error) {
    console.error("Inbound email webhook error:", error);
    return NextResponse.json(
      { error: "We could not process the inbound email just now." },
      { status: 500 }
    );
  }
}
