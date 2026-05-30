import "server-only";

import { createInboundEmailEnquiry } from "@/lib/inbound-email";

type GraphTokenResponse = {
  access_token: string;
};

type GraphMessage = {
  body?: {
    content?: string;
    contentType?: string;
  };
  bodyPreview?: string;
  from?: {
    emailAddress?: {
      address?: string;
      name?: string;
    };
  };
  id?: string;
  internetMessageId?: string;
  receivedDateTime?: string;
  subject?: string;
};

type GraphMessagesResponse = {
  value?: GraphMessage[];
};

function requireEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`missing_env:${name}`);
  }

  return value;
}

async function getGraphAccessToken() {
  const tenantId = requireEnv("M365_TENANT_ID");
  const clientId = requireEnv("M365_CLIENT_ID");
  const clientSecret = requireEnv("M365_CLIENT_SECRET");

  const response = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
      scope: "https://graph.microsoft.com/.default",
    }),
  });

  if (!response.ok) {
    throw new Error(`graph_token_failed:${await response.text()}`);
  }

  const json = (await response.json()) as GraphTokenResponse;

  if (!json.access_token) {
    throw new Error("graph_token_missing_access_token");
  }

  return json.access_token;
}

async function listRecentMailboxMessages() {
  const accessToken = await getGraphAccessToken();
  const mailbox = requireEnv("INBOUND_EMAIL_MAILBOX");
  const lookbackHours = Number(process.env.INBOUND_EMAIL_LOOKBACK_HOURS || "24");
  const top = Number(process.env.INBOUND_EMAIL_FETCH_LIMIT || "25");
  const sinceIso = new Date(Date.now() - lookbackHours * 60 * 60 * 1000).toISOString();
  const url = new URL(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(mailbox)}/mailFolders/inbox/messages`);

  url.searchParams.set(
    "$select",
    "id,internetMessageId,subject,from,body,bodyPreview,receivedDateTime"
  );
  url.searchParams.set("$orderby", "receivedDateTime desc");
  url.searchParams.set("$top", String(top));
  url.searchParams.set("$filter", `receivedDateTime ge ${sinceIso}`);

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'outlook.body-content-type="html"',
    },
  });

  if (!response.ok) {
    throw new Error(`graph_messages_failed:${await response.text()}`);
  }

  const json = (await response.json()) as GraphMessagesResponse;
  return json.value ?? [];
}

function normalizeGraphMessage(message: GraphMessage) {
  const fromEmail = message.from?.emailAddress?.address?.trim() || "";

  if (!fromEmail) {
    return null;
  }

  return {
    bodyHtml: message.body?.content || "",
    bodyText: message.bodyPreview || "",
    from: {
      email: fromEmail,
      name: message.from?.emailAddress?.name?.trim() || fromEmail,
    },
    graphMessageId: message.id?.trim() || "",
    messageId: message.internetMessageId?.trim() || message.id?.trim() || "",
    receivedAt: message.receivedDateTime?.trim() || new Date().toISOString(),
    subject: message.subject?.trim() || "",
  };
}

export async function pollInboundMailbox() {
  const messages = await listRecentMailboxMessages();
  const created: Array<{ refCode: string | null; requestId: string }> = [];
  let scanned = 0;

  for (const message of messages) {
    const normalized = normalizeGraphMessage(message);

    if (!normalized) {
      continue;
    }

    scanned += 1;

    try {
      const enquiry = await createInboundEmailEnquiry(normalized);
      if (enquiry.status === "imported") {
        created.push({
          refCode: enquiry.refCode,
          requestId: enquiry.requestId,
        });
      }
    } catch (error) {
      console.error("Inbound mailbox message import error:", {
        error,
        messageId: normalized.messageId,
        subject: normalized.subject,
      });
    }
  }

  return {
    created,
    scanned,
  };
}
