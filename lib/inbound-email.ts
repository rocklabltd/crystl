import "server-only";

import { createHash } from "node:crypto";

import { createPublicEnquiryFromPayload, type PublicEnquiryPayload } from "@/lib/public-enquiry";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type InboundEmailAddress = {
  email: string;
  name?: string;
};

export type InboundEmailPayload = {
  bodyHtml?: string;
  bodyText?: string;
  conversationId?: string;
  from: InboundEmailAddress;
  graphMessageId?: string;
  mailbox?: string;
  messageId?: string;
  receivedAt?: string;
  subject?: string;
};

type InboundEmailEnquiryResult = {
  opportunityId: string | null;
  refCode: string | null;
  requestId: string;
  status: "existing" | "ignored" | "imported";
  title: string | null;
};

type ExtractedEnquiry = {
  brand_or_company_name: string;
  country: string;
  email: string;
  extra_notes: string;
  formula_direction: string;
  full_name: string;
  general_description: string;
  ingredients_and_dosages: string;
  ingredient_dosage_notes: string;
  ingredient_recommendations: string;
  launch_timeline: string;
  needs_formulation_help: string;
  needs_packaging_label_help: string;
  packaging_type: string;
  pack_size: string;
  phone: string;
  product_type: string;
  product_goal: string;
  proposed_format: string;
  servings_per_unit: string;
  target_market: string;
  target_positioning: string;
  target_quantity: string;
};

function emptyExtractedEnquiry(): ExtractedEnquiry {
  return {
    brand_or_company_name: "",
    country: "",
    email: "",
    extra_notes: "",
    formula_direction: "",
    full_name: "",
    general_description: "",
    ingredients_and_dosages: "",
    ingredient_dosage_notes: "",
    ingredient_recommendations: "",
    launch_timeline: "",
    needs_formulation_help: "",
    needs_packaging_label_help: "",
    packaging_type: "",
    pack_size: "",
    phone: "",
    product_type: "",
    product_goal: "",
    proposed_format: "",
    servings_per_unit: "",
    target_market: "",
    target_positioning: "",
    target_quantity: "",
  };
}

function cleanText(value: string | undefined | null) {
  return (value || "").replace(/\r/g, "").trim();
}

function normalizeSubject(subject: string) {
  return cleanText(subject).replace(/^(?:(?:re|fw|fwd)\s*:\s*)+/i, "").trim();
}

function normalizeFingerprintText(value: string) {
  return cleanText(value).toLowerCase().replace(/\s+/g, " ").trim();
}

function buildInboundEmailFingerprint(options: {
  bodyText: string;
  fromEmail: string;
  subject: string;
}) {
  const normalizedSource = [
    normalizeFingerprintText(options.fromEmail),
    normalizeFingerprintText(normalizeSubject(options.subject)),
    normalizeFingerprintText(options.bodyText),
  ].join("||");

  return createHash("sha256").update(normalizedSource).digest("hex");
}

function stripHtml(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function formatSenderName(from: InboundEmailAddress) {
  const name = cleanText(from.name);
  if (name) {
    return name;
  }

  const localPart = cleanText(from.email).split("@")[0] || "";
  return localPart
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

function isInternalNotificationEmail(email: InboundEmailPayload) {
  const fromEmail = cleanText(email.from.email).toLowerCase();
  const fromName = cleanText(email.from.name).toLowerCase();
  const subject = cleanText(email.subject).toLowerCase();
  const notificationFromEmail = cleanText(process.env.SENDLAYER_FROM_EMAIL || process.env.NOTIFICATION_FROM_EMAIL).toLowerCase();

  if (!fromEmail) {
    return false;
  }

  const blockedSenderEmails = new Set([notificationFromEmail, "sales@supplementlab.uk"].filter(Boolean));

  if (blockedSenderEmails.has(fromEmail)) {
    return true;
  }

  const blockedSubjectPatterns = [
    /^new .*enquiry .* for supplement lab$/i,
    /^we have received your enquiry/i,
    /^thanks for your sendlayer order/i,
    /^welcome to sendlayer/i,
    /^you'?ve exceeded your sendlayer rate limit/i,
    /^action required:/i,
  ];

  if (blockedSubjectPatterns.some((pattern) => pattern.test(subject))) {
    return true;
  }

  if (fromName.includes("sendlayer")) {
    return true;
  }

  return false;
}

async function getWorkspaceContext() {
  const supabase = createSupabaseAdminClient();
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug, brand_name, name")
    .eq("slug", "supplement-lab")
    .single();

  if (!workspace) {
    throw new Error("workspace_not_found");
  }

  const { data: form } = await supabase
    .from("form_templates")
    .select("id")
    .eq("workspace_id", workspace.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return {
    formId: form?.id || null,
    workspaceBrand: workspace.brand_name || workspace.name,
    workspaceId: workspace.id,
    workspaceSlug: workspace.slug,
  };
}

type StoredRequestRow = {
  id: string;
  raw_payload_json: Record<string, unknown> | null;
};

function extractStoredInboundEmailBody(payload: Record<string, unknown>) {
  const explicitBody = cleanText(String(payload.inbound_email_body_text ?? ""));
  if (explicitBody) {
    return explicitBody;
  }

  const extraNotes = cleanText(String(payload.extra_notes ?? ""));
  const marker = "Inbound email:\n";
  const markerIndex = extraNotes.lastIndexOf(marker);

  if (markerIndex === -1) {
    return "";
  }

  return cleanText(extraNotes.slice(markerIndex + marker.length));
}

function buildStoredInboundEmailFingerprint(payload: Record<string, unknown>) {
  const savedFingerprint = cleanText(String(payload.inbound_email_fingerprint ?? ""));
  if (savedFingerprint) {
    return savedFingerprint;
  }

  const fromEmail = cleanText(String(payload.inbound_email_from_email ?? payload.email ?? ""));
  if (!fromEmail) {
    return "";
  }

  return buildInboundEmailFingerprint({
    bodyText: extractStoredInboundEmailBody(payload),
    fromEmail,
    subject: cleanText(String(payload.inbound_email_subject ?? "")),
  });
}

async function getExistingInboundEmailMatch(request: StoredRequestRow) {
  const supabase = createSupabaseAdminClient();
  const { data: opportunity } = await supabase
    .from("opportunities")
    .select("id, ref_code, title")
    .eq("request_id", request.id)
    .maybeSingle<{ id: string; ref_code: string | null; title: string | null }>();

  return {
    opportunityId: opportunity?.id ?? null,
    refCode: opportunity?.ref_code ?? null,
    requestId: request.id,
    title: opportunity?.title ?? null,
  };
}

async function findRequestByPayloadValue(
  workspaceId: string,
  payload: Record<string, string>
) {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from("requests")
    .select("id, raw_payload_json")
    .eq("workspace_id", workspaceId)
    .eq("source", "inbound_email")
    .contains("raw_payload_json", payload)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle<StoredRequestRow>();

  return data ?? null;
}

async function findExistingInboundEmailRequest(options: {
  bodyText: string;
  fromEmail: string;
  graphMessageId?: string;
  messageId: string;
  subject: string;
  workspaceId: string;
}) {
  const fingerprint = buildInboundEmailFingerprint({
    bodyText: options.bodyText,
    fromEmail: options.fromEmail,
    subject: options.subject,
  });

  const requestByMessageId =
    (options.messageId
      ? await findRequestByPayloadValue(options.workspaceId, {
          inbound_email_message_id: options.messageId,
        })
      : null) ??
    (options.graphMessageId
      ? await findRequestByPayloadValue(options.workspaceId, {
          inbound_email_graph_message_id: options.graphMessageId,
        })
      : null) ??
    (fingerprint
      ? await findRequestByPayloadValue(options.workspaceId, {
          inbound_email_fingerprint: fingerprint,
        })
      : null);

  if (requestByMessageId) {
    return getExistingInboundEmailMatch(requestByMessageId);
  }

  const supabase = createSupabaseAdminClient();
  const { data: candidateRows } = await supabase
    .from("requests")
    .select("id, raw_payload_json")
    .eq("workspace_id", options.workspaceId)
    .eq("source", "inbound_email")
    .contains("raw_payload_json", {
      inbound_email_from_email: cleanText(options.fromEmail),
    })
    .order("submitted_at", { ascending: false })
    .limit(100);

  const existingRequest = (candidateRows ?? []).find((row) => {
    const payload = (row.raw_payload_json ?? {}) as Record<string, unknown>;
    const savedMessageId = cleanText(String(payload.inbound_email_message_id ?? ""));
    const savedGraphMessageId = cleanText(String(payload.inbound_email_graph_message_id ?? ""));
    const savedFingerprint = buildStoredInboundEmailFingerprint(payload);

    return (
      (savedMessageId && savedMessageId === options.messageId) ||
      (options.graphMessageId && savedGraphMessageId === options.graphMessageId) ||
      (savedFingerprint && savedFingerprint === fingerprint)
    );
  }) as StoredRequestRow | undefined;

  if (!existingRequest) {
    return null;
  }

  return getExistingInboundEmailMatch(existingRequest);
}

async function extractEmailEnquiryWithAi(options: {
  bodyText: string;
  from: InboundEmailAddress;
  subject: string;
}) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return emptyExtractedEnquiry();
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "supplement_lab_inbound_email",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              brand_or_company_name: { type: "string" },
              country: { type: "string" },
              email: { type: "string" },
              extra_notes: { type: "string" },
              formula_direction: { type: "string" },
              full_name: { type: "string" },
              general_description: { type: "string" },
              ingredients_and_dosages: { type: "string" },
              ingredient_dosage_notes: { type: "string" },
              ingredient_recommendations: { type: "string" },
              launch_timeline: { type: "string" },
              needs_formulation_help: { type: "string" },
              needs_packaging_label_help: { type: "string" },
              packaging_type: { type: "string" },
              pack_size: { type: "string" },
              phone: { type: "string" },
              product_type: { type: "string" },
              product_goal: { type: "string" },
              proposed_format: { type: "string" },
              servings_per_unit: { type: "string" },
              target_market: { type: "string" },
              target_positioning: { type: "string" },
              target_quantity: { type: "string" },
            },
            required: [
              "brand_or_company_name",
              "country",
              "email",
              "extra_notes",
              "formula_direction",
              "full_name",
              "general_description",
              "ingredients_and_dosages",
              "ingredient_dosage_notes",
              "ingredient_recommendations",
              "launch_timeline",
              "needs_formulation_help",
              "needs_packaging_label_help",
              "packaging_type",
              "pack_size",
              "phone",
              "product_type",
              "product_goal",
              "proposed_format",
              "servings_per_unit",
              "target_market",
              "target_positioning",
              "target_quantity",
            ],
          },
        },
      },
      messages: [
        {
          role: "system",
          content: [
            "You extract Supplement Lab sales enquiry details from inbound emails.",
            "Use UK English assumptions and supplement-industry context.",
            "Return only fields you can infer with reasonable confidence. Leave unknown values blank.",
            "Do not invent quantities, dosages, or compliance claims.",
            "product_type should be the clearest plain-English summary of what they want to make.",
            "product_goal should be the main benefit or commercial aim if stated.",
            "proposed_format should be capsules, powder, gummies, tincture, softgels, sachets, liquid, or similar if stated or strongly implied.",
            "ingredients_and_dosages should only include dosages if the email actually includes them.",
            "extra_notes should hold the most useful remaining context for a supplier-ready brief.",
            "If the sender signs off with a name, use it as full_name.",
            "If a brand is mentioned, capture it, but leave blank if unclear.",
            "formula_direction can be have_ingredients, need_help, or blank.",
            "needs_formulation_help and needs_packaging_label_help must be yes, no, or blank.",
          ].join("\n"),
        },
        {
          role: "user",
          content: [
            `Sender name: ${options.from.name || ""}`,
            `Sender email: ${options.from.email}`,
            `Subject: ${options.subject}`,
            "",
            "Email body:",
            options.bodyText,
          ].join("\n"),
        },
      ],
    }),
  });

  if (!response.ok) {
    return emptyExtractedEnquiry();
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content;

  if (!content) {
    return emptyExtractedEnquiry();
  }

  return { ...emptyExtractedEnquiry(), ...(JSON.parse(content) as Partial<ExtractedEnquiry>) };
}

function buildFallbackPayload(options: {
  bodyText: string;
  extracted: ExtractedEnquiry;
  from: InboundEmailAddress;
  graphMessageId?: string;
  messageId: string;
  receivedAt: string;
  subject: string;
}) {
  const senderName = formatSenderName(options.from);
  const trimmedSubject = cleanText(options.subject);
  const firstBodyLine =
    cleanText(options.bodyText)
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean) || "";

  const productType =
    cleanText(options.extracted.product_type) ||
    trimmedSubject ||
    firstBodyLine ||
    "Email enquiry";

  const notes = [
    cleanText(options.extracted.general_description),
    cleanText(options.extracted.extra_notes),
    trimmedSubject ? `Email subject: ${trimmedSubject}` : "",
    options.bodyText ? `Inbound email:\n${options.bodyText}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const payload: PublicEnquiryPayload = {
    full_name: cleanText(options.extracted.full_name) || senderName || options.from.email,
    email: cleanText(options.extracted.email) || cleanText(options.from.email),
    phone: cleanText(options.extracted.phone),
    brand_or_company_name: cleanText(options.extracted.brand_or_company_name),
    country: cleanText(options.extracted.country),
    product_type: productType,
    product_goal: cleanText(options.extracted.product_goal),
    proposed_format: cleanText(options.extracted.proposed_format),
    pack_size: cleanText(options.extracted.pack_size),
    packaging_type: cleanText(options.extracted.packaging_type),
    packaging_preference: cleanText(options.extracted.packaging_type),
    target_quantity: cleanText(options.extracted.target_quantity),
    target_market: cleanText(options.extracted.target_market),
    target_positioning: cleanText(options.extracted.target_positioning),
    budget_positioning: cleanText(options.extracted.target_positioning),
    launch_timeline: cleanText(options.extracted.launch_timeline),
    ingredients_and_dosages: cleanText(options.extracted.ingredients_and_dosages),
    ingredient_recommendations: cleanText(options.extracted.ingredient_recommendations),
    ingredient_dosage_notes: cleanText(options.extracted.ingredient_dosage_notes),
    needs_formulation_help: cleanText(options.extracted.needs_formulation_help),
    needs_packaging_label_help: cleanText(options.extracted.needs_packaging_label_help),
    formula_direction: cleanText(options.extracted.formula_direction),
    servings_per_unit: cleanText(options.extracted.servings_per_unit),
    general_description: cleanText(options.extracted.general_description),
    extra_notes: notes,
    inbound_email_graph_message_id: cleanText(options.graphMessageId || ""),
    inbound_email_fingerprint: buildInboundEmailFingerprint({
      bodyText: options.bodyText,
      fromEmail: cleanText(options.from.email),
      subject: trimmedSubject,
    }),
    inbound_email_body_text: cleanText(options.bodyText),
    inbound_email_message_id: options.messageId,
    inbound_email_received_at: options.receivedAt,
    inbound_email_from_name: senderName,
    inbound_email_from_email: cleanText(options.from.email),
    inbound_email_subject: trimmedSubject,
  };

  return payload;
}

export async function createInboundEmailEnquiry(email: InboundEmailPayload): Promise<InboundEmailEnquiryResult> {
  if (isInternalNotificationEmail(email)) {
    return {
      opportunityId: null,
      refCode: null,
      requestId: `ignored:${cleanText(email.messageId) || cleanText(email.graphMessageId) || crypto.randomUUID()}`,
      status: "ignored",
      title: null,
    };
  }

  const workspace = await getWorkspaceContext();
  const subject = cleanText(email.subject);
  const receivedAt = cleanText(email.receivedAt) || new Date().toISOString();
  const messageId = cleanText(email.messageId) || crypto.randomUUID();
  const graphMessageId = cleanText(email.graphMessageId);
  const bodyText = cleanText(email.bodyText) || stripHtml(cleanText(email.bodyHtml));
  const existing = await findExistingInboundEmailRequest({
    bodyText,
    fromEmail: cleanText(email.from.email),
    graphMessageId,
    messageId,
    subject,
    workspaceId: workspace.workspaceId,
  });

  if (existing) {
    return {
      ...existing,
      status: "existing",
    };
  }

  const extracted = await extractEmailEnquiryWithAi({
    bodyText,
    from: email.from,
    subject,
  });

  const payload = buildFallbackPayload({
    bodyText,
    extracted,
    from: email.from,
    graphMessageId,
    messageId,
    receivedAt,
    subject,
  });

  const created = await createPublicEnquiryFromPayload({
    formId: workspace.formId,
    payload,
    source: "inbound_email",
    workspaceBrand: workspace.workspaceBrand,
    workspaceId: workspace.workspaceId,
    workspaceSlug: workspace.workspaceSlug,
  });

  return {
    ...created,
    status: "imported",
  };
}
