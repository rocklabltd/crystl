import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type NotificationPayload = Record<string, string>;

type OpportunitySummary = {
  id: string;
  ref_code: string | null;
  title: string | null;
};

async function logNotificationActivity(options: {
  activityType: string;
  activityText: string;
  metadata?: Record<string, string | null>;
  opportunityId: string | null;
  requestId: string;
  workspaceId: string;
}) {
  if (!options.opportunityId) {
    return;
  }

  const supabase = createSupabaseAdminClient();
  await supabase.from("activity_logs").insert({
    workspace_id: options.workspaceId,
    opportunity_id: options.opportunityId,
    user_id: null,
    activity_type: options.activityType,
    activity_text: options.activityText,
    metadata_json: {
      request_id: options.requestId,
      ...options.metadata,
    },
  });
}

function getAdminPortalBaseUrl() {
  const configured =
    process.env.ADMIN_PORTAL_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL;

  if (!configured) {
    return "https://app.supplementlab.uk";
  }

  const normalized = configured.startsWith("http") ? configured : `https://${configured}`;
  return normalized.replace(/\/$/, "");
}

function getNotificationFromEmail() {
  return (
    process.env.SENDLAYER_FROM_EMAIL ||
    process.env.NOTIFICATION_FROM_EMAIL ||
    "notifications@supplementlab.uk"
  );
}

function getNotificationFromName() {
  return process.env.SENDLAYER_FROM_NAME || process.env.NOTIFICATION_FROM_NAME || "Supplement Lab";
}

async function getAdminNotificationRecipient(workspaceId: string) {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from("workspaces")
    .select("admin_notification_email")
    .eq("id", workspaceId)
    .maybeSingle<{ admin_notification_email: string | null }>();

  return (
    data?.admin_notification_email?.trim() ||
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    "martin@bodyandmindbotanicals.com"
  );
}

function getPublicSiteBaseUrl() {
  return getAdminPortalBaseUrl();
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function findOpportunityByRequestId(requestId: string) {
  const supabase = createSupabaseAdminClient();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data } = await supabase
      .from("opportunities")
      .select("id, ref_code, title")
      .eq("request_id", requestId)
      .maybeSingle<OpportunitySummary>();

    if (data?.id) {
      return data;
    }

    if (attempt < 4) {
      await wait(200);
    }
  }

  return null;
}

function buildSummaryRows(payload: NotificationPayload) {
  return [
    ["Product", payload.product_type || payload.product_goal || "Not provided"],
    ["Format", payload.proposed_format || "Not provided"],
    ["Company / brand", payload.brand_or_company_name || "Not provided"],
    ["Contact", payload.full_name || "Not provided"],
    ["Email", payload.email || "Not provided"],
    ["Phone", payload.phone || "Not provided"],
    ["Target quantity", payload.target_quantity || "Not provided"],
    ["Pack size", payload.pack_size || "Not provided"],
    ["Packaging", payload.packaging_preference || payload.packaging_type || "Not provided"],
    ["Timeline", payload.launch_timeline || "Not provided"],
  ];
}

function buildDetailText(payload: NotificationPayload) {
  const sections = [
    payload.product_goal ? `Target benefit: ${payload.product_goal}` : null,
    payload.target_market ? `Target market: ${payload.target_market}` : null,
    payload.target_positioning ? `Positioning: ${payload.target_positioning}` : null,
    payload.ingredient_recommendations ? `Ingredient direction: ${payload.ingredient_recommendations}` : null,
    payload.ingredients_and_dosages ? `Ingredients / dosages: ${payload.ingredients_and_dosages}` : null,
    payload.extra_notes ? `Notes: ${payload.extra_notes}` : null,
  ].filter(Boolean);

  return sections.join("\n\n");
}

function splitFirstName(fullName: string) {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return "";
  }

  return trimmed.split(/\s+/)[0] ?? "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendAdminEnquiryNotification(options: {
  payload: NotificationPayload;
  requestId: string;
  source: string;
  workspaceBrand: string;
  workspaceSlug: string;
  workspaceId: string;
}) {
  const apiKey = process.env.SENDLAYER_API_KEY;
  const opportunity = await findOpportunityByRequestId(options.requestId);
  const refCode = opportunity?.ref_code || options.requestId;
  const sourceLabel =
    options.source === "ai_chat"
      ? "Aimee chat"
      : options.source === "inbound_email"
        ? "Email enquiry"
        : "Website form";

  if (!apiKey) {
    console.warn("SENDLAYER_API_KEY is not configured, skipping admin enquiry notification.");
    await logNotificationActivity({
      activityText: `Admin notification skipped for ${refCode} because SendLayer is not configured`,
      activityType: "admin_notification_skipped",
      metadata: {
        reason: "missing_sendlayer_api_key",
        source: options.source,
      },
      opportunityId: opportunity?.id ?? null,
      requestId: options.requestId,
      workspaceId: options.workspaceId,
    });
    return;
  }

  const portalBaseUrl = getAdminPortalBaseUrl();
  const opportunityUrl = opportunity?.id
    ? `${portalBaseUrl}/app/opportunities/${opportunity.id}`
    : `${portalBaseUrl}/app/requests`;
  const subject = `New ${sourceLabel} enquiry ${refCode} for ${options.workspaceBrand}`;
  const adminRecipient = await getAdminNotificationRecipient(options.workspaceId);
  const summaryRows = buildSummaryRows(options.payload);
  const detailText = buildDetailText(options.payload);

  const text = [
    `A new ${sourceLabel.toLowerCase()} enquiry has been submitted for ${options.workspaceBrand}.`,
    "",
    `Reference: ${refCode}`,
    `Opportunity link: ${opportunityUrl}`,
    "",
    ...summaryRows.map(([label, value]) => `${label}: ${value}`),
    detailText ? "" : null,
    detailText || null,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5;">
      <h2 style="margin: 0 0 16px;">New ${escapeHtml(sourceLabel)} enquiry</h2>
      <p style="margin: 0 0 16px;">
        A new enquiry has been submitted for ${escapeHtml(options.workspaceBrand)}.
      </p>
      <p style="margin: 0 0 20px;">
        <strong>Reference:</strong> ${escapeHtml(refCode)}<br />
        <a href="${escapeHtml(opportunityUrl)}">Open in admin portal</a>
      </p>
      <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 20px;">
        ${summaryRows
          .map(
            ([label, value]) => `
              <tr>
                <td style="padding: 4px 12px 4px 0; font-weight: 700; vertical-align: top;">${escapeHtml(label)}</td>
                <td style="padding: 4px 0;">${escapeHtml(value)}</td>
              </tr>
            `
          )
          .join("")}
      </table>
      ${
        detailText
          ? `<p style="margin: 0; white-space: pre-wrap;">${escapeHtml(detailText)}</p>`
          : ""
      }
    </div>
  `;

  const response = await fetch("https://console.sendlayer.com/api/v1/email", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      From: {
        email: getNotificationFromEmail(),
        name: getNotificationFromName(),
      },
      To: [
        {
          email: adminRecipient,
          name: "Supplement Lab Admin",
        },
      ],
      Subject: subject,
      ContentType: "HTML",
      HTMLContent: html,
      PlainContent: text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    await logNotificationActivity({
      activityText: `Admin notification failed for ${refCode}`,
      activityType: "admin_notification_failed",
      metadata: {
        error: errorText || response.statusText,
        source: options.source,
      },
      opportunityId: opportunity?.id ?? null,
      requestId: options.requestId,
      workspaceId: options.workspaceId,
    });
    throw new Error(`notification_email_failed:${errorText || response.statusText}`);
  }

  const responsePayload = (await response.json()) as { MessageID?: string };
  await logNotificationActivity({
    activityText: `Admin notification sent for ${refCode} to ${adminRecipient}`,
    activityType: "admin_notification_sent",
    metadata: {
      recipient: adminRecipient,
      message_id: responsePayload.MessageID || null,
      source: options.source,
    },
    opportunityId: opportunity?.id ?? null,
    requestId: options.requestId,
    workspaceId: options.workspaceId,
  });
}

export async function sendCustomerEnquiryConfirmation(options: {
  payload: NotificationPayload;
  requestId: string;
  workspaceBrand: string;
  workspaceId: string;
}) {
  const apiKey = process.env.SENDLAYER_API_KEY;
  const opportunity = await findOpportunityByRequestId(options.requestId);
  const refCode = opportunity?.ref_code || options.requestId;
  const customerEmail = options.payload.email?.trim() || "";

  if (!customerEmail) {
    await logNotificationActivity({
      activityText: `Customer confirmation skipped for ${refCode} because no customer email was provided`,
      activityType: "customer_confirmation_skipped",
      metadata: {
        reason: "missing_customer_email",
      },
      opportunityId: opportunity?.id ?? null,
      requestId: options.requestId,
      workspaceId: options.workspaceId,
    });
    return;
  }

  if (!apiKey) {
    console.warn("SENDLAYER_API_KEY is not configured, skipping customer confirmation.");
    await logNotificationActivity({
      activityText: `Customer confirmation skipped for ${refCode} because SendLayer is not configured`,
      activityType: "customer_confirmation_skipped",
      metadata: {
        reason: "missing_sendlayer_api_key",
        customer_email: customerEmail,
      },
      opportunityId: opportunity?.id ?? null,
      requestId: options.requestId,
      workspaceId: options.workspaceId,
    });
    return;
  }

  const firstName = splitFirstName(options.payload.full_name || "");
  const logoUrl = `${getPublicSiteBaseUrl()}/supplement-lab-mark.png`;
  const summaryRows = buildSummaryRows(options.payload);
  const detailText = buildDetailText(options.payload);
  const subject = `We have received your enquiry ${refCode}`;

  const text = [
    `Hi ${firstName || "there"},`,
    "",
    `Thank you for your enquiry with ${options.workspaceBrand}.`,
    `We have received it and your reference number is ${refCode}.`,
    "",
    "A quick summary of your enquiry:",
    ...summaryRows.map(([label, value]) => `${label}: ${value}`),
    detailText ? "" : null,
    detailText || null,
    "",
    "Our team will review the brief and come back to you with the best next step for formulation and manufacturing.",
    "We will send a confirmation email shortly. If it does not appear within the next 5 minutes, please check your junk mail.",
    "",
    "Supplement Lab",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="margin:0; padding:32px 16px; background:#2f3940; font-family:Arial, sans-serif; color:#ffffff;">
      <div style="max-width:680px; margin:0 auto;">
        <div style="text-align:center; margin-bottom:28px;">
          <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(options.workspaceBrand)}" style="height:84px; width:auto; display:block; margin:0 auto 12px;" />
          <div style="font-size:28px; font-weight:700; line-height:1.2;">We have your enquiry</div>
        </div>

        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:28px; padding:28px;">
          <p style="margin:0 0 16px; color:rgba(255,255,255,0.92);">Hi ${escapeHtml(firstName || "there")},</p>
          <p style="margin:0 0 16px; color:rgba(255,255,255,0.82);">
            Thank you for your enquiry with ${escapeHtml(options.workspaceBrand)}. We have received it and your reference number is
            <strong style="color:#ffffff;"> ${escapeHtml(refCode)}</strong>.
          </p>
          <p style="margin:0 0 20px; color:rgba(255,255,255,0.82);">
            Our team will review the brief and come back to you with the best next step for formulation and manufacturing.
          </p>
          <p style="margin:0 0 20px; color:rgba(255,255,255,0.64); font-size:14px;">
            We will send a confirmation email shortly. If it does not appear within the next 5 minutes, please check your junk mail.
          </p>

          <div style="border:1px solid rgba(255,255,255,0.12); border-radius:22px; padding:18px 20px; background:rgba(255,255,255,0.04);">
            <div style="font-size:12px; font-weight:700; letter-spacing:0.22em; text-transform:uppercase; color:rgba(255,255,255,0.55); margin-bottom:12px;">
              Enquiry summary
            </div>
            <table cellpadding="0" cellspacing="0" border="0" style="width:100%;">
              ${summaryRows
                .map(
                  ([label, value]) => `
                    <tr>
                      <td style="padding:6px 14px 6px 0; font-weight:700; vertical-align:top; color:#ffffff; width:170px;">${escapeHtml(label)}</td>
                      <td style="padding:6px 0; color:rgba(255,255,255,0.82);">${escapeHtml(value)}</td>
                    </tr>
                  `
                )
                .join("")}
            </table>
            ${
              detailText
                ? `<div style="margin-top:16px; white-space:pre-wrap; color:rgba(255,255,255,0.82);">${escapeHtml(detailText)}</div>`
                : ""
            }
          </div>
        </div>

        <p style="margin:18px 0 0; text-align:center; font-size:13px; color:rgba(255,255,255,0.58);">
          Supplement Lab
        </p>
      </div>
    </div>
  `;

  const response = await fetch("https://console.sendlayer.com/api/v1/email", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      From: {
        email: getNotificationFromEmail(),
        name: getNotificationFromName(),
      },
      To: [
        {
          email: customerEmail,
          name: options.payload.full_name || "Customer",
        },
      ],
      Subject: subject,
      ContentType: "HTML",
      HTMLContent: html,
      PlainContent: text,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    await logNotificationActivity({
      activityText: `Customer confirmation failed for ${refCode}`,
      activityType: "customer_confirmation_failed",
      metadata: {
        error: errorText || response.statusText,
        customer_email: customerEmail,
      },
      opportunityId: opportunity?.id ?? null,
      requestId: options.requestId,
      workspaceId: options.workspaceId,
    });
    throw new Error(`customer_confirmation_failed:${errorText || response.statusText}`);
  }

  const responsePayload = (await response.json()) as { MessageID?: string };
  await logNotificationActivity({
    activityText: `Customer confirmation sent for ${refCode} to ${customerEmail}`,
    activityType: "customer_confirmation_sent",
    metadata: {
      customer_email: customerEmail,
      message_id: responsePayload.MessageID || null,
    },
    opportunityId: opportunity?.id ?? null,
    requestId: options.requestId,
    workspaceId: options.workspaceId,
  });
}
