import type {
  ContactRecord,
  FlashMessage,
  NextActionState,
  PricingGuidance,
  QuoteRecord,
  RequestRecord,
  SupplierDirectoryRecord,
  StructuredRequirementRecord,
  SupplierResponseRecord,
  SupplierRfqRecord,
  WorkflowRailStep,
  WorkspaceSection,
} from "./types";

export const stages = [
  "new",
  "reviewing",
  "awaiting_info",
  "sent_for_pricing",
  "supplier_response_received",
  "quote_ready",
  "quote_sent",
  "won",
  "lost",
] as const;

export const priorities = ["low", "normal", "high", "urgent"] as const;

export function humanize(value: string) { return value.replaceAll("_", " "); }

export function stageTone(stage: string) {
  switch (stage) {
    case "awaiting_info": return "border-amber-200 bg-amber-50 text-amber-800";
    case "reviewing": return "border-slate-200 bg-slate-50 text-slate-800";
    case "sent_for_pricing": return "border-sky-200 bg-sky-50 text-sky-800";
    case "supplier_response_received": return "border-cyan-200 bg-cyan-50 text-cyan-800";
    case "quote_ready": return "border-indigo-200 bg-indigo-50 text-indigo-800";
    case "won": return "border-green-200 bg-green-50 text-green-800";
    case "lost": return "border-red-200 bg-red-50 text-red-700";
    case "quote_sent": return "border-blue-200 bg-blue-50 text-blue-700";
    default: return "border-black/10 bg-white text-neutral-800";
  }
}

export function stageGuidance(stage: string) {
  switch (stage) {
    case "new":
      return "Fresh enquiry that still needs first review.";
    case "reviewing":
      return "You are shaping the brief and deciding the next commercial step.";
    case "awaiting_info":
      return "Waiting on the customer to come back with more detail.";
    case "sent_for_pricing":
      return "Supplier handoff is out and pricing is being chased.";
    case "supplier_response_received":
      return "Supplier pricing is in and ready to turn into a quote basis.";
    case "quote_ready":
      return "Commercial basis is set and the customer draft can be prepared.";
    case "quote_sent":
      return "Customer quote has gone out and now needs follow-up.";
    case "won":
      return "The opportunity is closed as won.";
    case "lost":
      return "The opportunity is closed as lost.";
    default:
      return "Current workflow stage.";
  }
}

export function formatDate(value?: string | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function contactName(contact?: ContactRecord | null) {
  if (!contact) return "No contact linked";
  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim();
  return fullName || contact.company_name || "Unnamed contact";
}

export function formatCurrency(currency: string, amount: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}

export function getFlashMessage(error?: string, saved?: string, reason?: string): FlashMessage | null {
  const successMap: Record<string, string> = {
    workflow: "Opportunity workflow updated.",
    notes: "Opportunity notes saved.",
    deal_amount: "Deal amount saved.",
    requirement: "Structured requirement saved.",
    rfq: "Supplier message draft created.",
    rfq_sent: "Supplier message marked sent. Next step: capture the supplier reply.",
    rfq_updated: "Supplier message updated.",
    rfq_duplicated: "Supplier message duplicated as a draft.",
    response: "Supplier reply logged.",
    response_preferred: "Supplier reply logged and set as the preferred pricing basis.",
    response_updated: "Supplier reply updated.",
    quote: "Customer pricing draft created.",
    quote_sent: "Customer pricing draft created and marked sent.",
    quote_updated: "Customer pricing draft updated.",
    quote_revision: "Customer pricing revision created as a draft.",
  };
  if (saved && successMap[saved]) return { tone: "success", text: successMap[saved] };
  switch (error) {
    case "forbidden": return { tone: "error", text: "Your role cannot edit this opportunity." };
    case "validation": return { tone: "error", text: "Please check the form and try again." };
    case "close_reason": return { tone: "error", text: "Add an outcome reason before marking this opportunity won or lost." };
    case "stage_blocked": return { tone: "error", text: reason || "Complete the earlier workflow step before moving this opportunity forward." };
    case "quote_basis": return { tone: "error", text: "Choose a preferred supplier response before creating a customer quote." };
    case "json": return { tone: "error", text: "Requirement JSON must be valid JSON." };
    case "rfq": return { tone: "error", text: "Choose a supplier message linked to this opportunity." };
    case "save": return { tone: "error", text: "We could not save your changes." };
    case "save_notes": return { tone: "error", text: "We could not save your notes." };
    case "save_deal_amount": return { tone: "error", text: "We could not save the deal amount." };
    default: return null;
  }
}

function getPayloadText(payload: Record<string, unknown> | undefined, key: string) {
  const value = payload?.[key];
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number") return String(value);
  return null;
}

function buildSection(title: string, lines: Array<string | null>) {
  const filteredLines = lines.filter((line): line is string => Boolean(line && line.trim()));
  if (filteredLines.length === 0) return null;
  return [title, "", ...filteredLines].join("\n");
}

export function buildDefaultRfqSubject(opportunity: { ref_code: string; title: string }, requirement: StructuredRequirementRecord | null) {
  if (requirement?.product_type) return `Supplier brief - ${requirement.product_type} - ${opportunity.ref_code}`;
  return `Supplier brief - ${opportunity.title}`;
}

export function buildSupplierBriefDetail(opportunity: { ref_code: string; title: string }, requirement: StructuredRequirementRecord | null, request: RequestRecord | null) {
  const payload = request?.raw_payload_json;
  const productType = requirement?.product_type || requirement?.format || getPayloadText(payload, "product_type");
  const targetBenefit = requirement?.target_benefit || getPayloadText(payload, "product_goal");
  const quantity = requirement?.quantity_units ? String(requirement.quantity_units) : getPayloadText(payload, "target_quantity");
  const packSize = requirement?.pack_size || getPayloadText(payload, "pack_size");
  const packaging = requirement?.packaging_type || getPayloadText(payload, "packaging_preference");
  const market = requirement?.market || getPayloadText(payload, "target_market");
  const timeline = requirement?.timeline || getPayloadText(payload, "launch_timeline");
  const formulaDirection = getPayloadText(payload, "formula_direction");
  const ingredients = getPayloadText(payload, "ingredients_and_dosages");
  const notes = getPayloadText(payload, "extra_notes");
  const positioning = requirement?.target_positioning || getPayloadText(payload, "budget_positioning");
  const formulationHelp = requirement?.formulation_support_needed ? "Customer would like formulation support." : getPayloadText(payload, "needs_formulation_help") === "yes" ? "Customer would like formulation support." : null;
  const packagingHelp = getPayloadText(payload, "needs_packaging_label_help") === "yes" ? "Customer would also like packaging / label support." : null;
  const formulaLines = ingredients ? ingredients.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => (line.startsWith("-") || line.startsWith("?") ? line : `- ${line}`)) : [];
  if (formulaLines.length === 0 && formulaDirection) formulaLines.push(`- Formula direction: ${formulaDirection}`);
  if (formulaLines.length === 0 && requirement?.cleaned_summary) formulaLines.push(`- ${requirement.cleaned_summary}`);
  const requestAsks = [
    quantity ? `- Cost per unit at ${quantity} units.` : "- Cost per unit at the advised MOQ.",
    "- Lead time from formulation sign-off to production.",
    packaging ? `- Any MOQ or pricing impact for ${packaging.toLowerCase()} or packaging upgrades.` : "- Any MOQ or pricing impact for packaging options or upgrades.",
    ingredients ? "- Please flag any standardised, branded, or cost-saving ingredient options where relevant." : null,
    formulationHelp ? "- Please advise if you can support formulation refinement before production." : null,
  ].filter((line): line is string => Boolean(line));
  return [
    `${opportunity.ref_code} - ${opportunity.title}`,
    buildSection("Product Overview", [
      productType ? `Format: ${productType}` : null,
      targetBenefit ? `Target benefit: ${targetBenefit}` : null,
      packSize ? `Pack size: ${packSize}` : null,
      quantity ? `MOQ: ${quantity} units` : null,
      market ? `Target market: ${market}` : null,
      positioning ? `Positioning: ${positioning}` : null,
      timeline ? `Target timeline: ${timeline}` : null,
    ]),
    buildSection("Proposed Formula", [...formulaLines, formulationHelp]),
    buildSection("Packaging", [packaging ? `Packaging preference: ${packaging}` : null, packagingHelp, notes ? `Notes: ${notes}` : null]),
    buildSection("Request", requestAsks),
  ].filter((section): section is string => Boolean(section && section.trim())).join("\n\n");
}

export function buildDefaultRfqBody(
  opportunity: { ref_code: string; title: string },
  requirement: StructuredRequirementRecord | null,
  request: RequestRecord | null,
  supplier?: SupplierDirectoryRecord | null
) {
  const greetingTarget = supplier?.contact_name?.trim() || supplier?.name?.trim() || "there";
  const detailBlock = buildSupplierBriefDetail(opportunity, requirement, request);

  return [
    `Hi ${greetingTarget},`,
    "",
    "Can you please price up this new request for me?",
    "",
    detailBlock,
    "",
    "Please share MOQ, unit cost, lead time, and any important assumptions or options to watch for.",
    "",
    `Thanks,`,
    "Martin",
  ].join("\n");
}

export function buildSupplierPromptPack(
  opportunity: { ref_code: string; title: string },
  requirement: StructuredRequirementRecord | null,
  request: RequestRecord | null
) {
  const briefBody = buildSupplierBriefDetail(opportunity, requirement, request);

  return [
    "Rewrite this into a concise WhatsApp message for my supplier.",
    "Keep it practical, commercially clear, and easy to reply to.",
    "Do not invent facts or pricing.",
    "Ask for MOQ, unit cost, lead time, and any important assumptions.",
    "",
    "Customer brief:",
    briefBody,
  ].join("\n");
}

export function buildCustomerEmailPromptPack(
  opportunity: { ref_code: string; title: string },
  requirement: StructuredRequirementRecord | null,
  request: RequestRecord | null,
  preferredResponse: SupplierResponseRecord | null,
  suggestedSellPrice?: number | null
) {
  const payload = request?.raw_payload_json;
  const customerName =
    getPayloadText(payload, "full_name") ||
    getPayloadText(payload, "brand_or_company_name") ||
    "the customer";
  const productType =
    requirement?.product_type ||
    requirement?.format ||
    getPayloadText(payload, "product_type") ||
    opportunity.title;
  const quantity =
    requirement?.quantity_units?.toString() ||
    getPayloadText(payload, "target_quantity") ||
    "MOQ to confirm";
  const leadTime =
    preferredResponse?.lead_time_days != null
      ? `${preferredResponse.lead_time_days} days`
      : requirement?.timeline || getPayloadText(payload, "launch_timeline") || "to confirm";
  const supplierSummary = [
    preferredResponse?.unit_price != null ? `Supplier unit cost: ${preferredResponse.currency} ${preferredResponse.unit_price}` : null,
    preferredResponse?.moq != null ? `Supplier MOQ: ${preferredResponse.moq}` : null,
    preferredResponse?.tooling_cost != null ? `Tooling cost: ${preferredResponse.currency} ${preferredResponse.tooling_cost}` : null,
    preferredResponse?.formulation_cost != null ? `Formulation cost: ${preferredResponse.currency} ${preferredResponse.formulation_cost}` : null,
    preferredResponse?.response_notes || null,
  ]
    .filter((line): line is string => Boolean(line && line.trim()))
    .join("\n");

  return [
    "Draft a polished customer email for this quote opportunity.",
    "Use a confident but friendly commercial tone.",
    "Do not mention internal margin or supplier-only notes.",
    "Include the main commercial points and a clear next step.",
    "",
    `Customer: ${customerName}`,
    `Opportunity ref: ${opportunity.ref_code}`,
    `Product: ${productType}`,
    `Quantity / MOQ: ${quantity}`,
    `Lead time: ${leadTime}`,
    suggestedSellPrice != null && preferredResponse?.currency
      ? `Target sell price to present: ${preferredResponse.currency} ${suggestedSellPrice.toFixed(2)}`
      : null,
    "",
    "Internal brief summary:",
    requirement?.cleaned_summary || buildSupplierBriefDetail(opportunity, requirement, request),
    "",
    supplierSummary ? `Supplier basis:\n${supplierSummary}` : null,
  ]
    .filter((line): line is string => Boolean(line && line.trim()))
    .join("\n");
}

export function buildSupplierReplyPromptPack(
  opportunity: { ref_code: string; title: string },
  requirement: StructuredRequirementRecord | null,
  request: RequestRecord | null,
  latestResponse: SupplierResponseRecord | null
) {
  return [
    "Review this supplier reply and help me turn it into the next customer step.",
    "Do not invent supplier facts or pricing that are not in the reply.",
    "First, extract the key commercial points:",
    "- MOQ",
    "- unit cost",
    "- lead time",
    "- tooling or formulation costs",
    "- any important assumptions or caveats",
    "Then suggest sensible sell prices with margin logic.",
    "Finally, draft a polished customer email I can send.",
    "",
    `Opportunity ref: ${opportunity.ref_code}`,
    `Product: ${opportunity.title}`,
    "",
    "Customer brief:",
    requirement?.cleaned_summary || buildSupplierBriefDetail(opportunity, requirement, request),
    "",
    "Supplier reply:",
    latestResponse?.raw_response_text?.trim() || latestResponse?.response_notes?.trim() || "No supplier reply saved yet.",
  ].join("\n");
}

export function buildMailtoHref(
  rfq: Pick<SupplierRfqRecord, "supplier_email" | "supplier_contact_method" | "supplier_contact_value" | "rfq_subject" | "rfq_body">
) {
  const emailAddress =
    rfq.supplier_contact_method === "email" ? rfq.supplier_contact_value || rfq.supplier_email : rfq.supplier_email;
  if (!emailAddress) return null;
  const params = new URLSearchParams();
  if (rfq.rfq_subject) params.set("subject", rfq.rfq_subject);
  if (rfq.rfq_body) params.set("body", rfq.rfq_body);
  const query = params.toString();
  return `mailto:${emailAddress}${query ? `?${query}` : ""}`;
}

export function buildPricingGuidance(response: SupplierResponseRecord | null): PricingGuidance | null {
  if (!response?.unit_price) return null;
  const responseMoq = Math.max(response.moq ?? 1, 1);
  const toolingCost = response.tooling_cost ?? 0;
  const formulationCost = response.formulation_cost ?? 0;
  const oneTimePerUnit = (toolingCost + formulationCost) / responseMoq;
  const landedUnitCost = response.unit_price + oneTimePerUnit;
  return {
    currency: response.currency,
    responseMoq,
    toolingCost,
    formulationCost,
    supplierUnitCost: response.unit_price,
    landedUnitCost,
    marginTargets: [35, 45, 55].map((marginPercent) => {
      const sellPrice = landedUnitCost / (1 - marginPercent / 100);
      return { marginPercent, sellPrice, grossProfit: sellPrice - landedUnitCost };
    }),
  };
}

function getRailStepKey(stage: string) {
  if (stage === "new") return "new";
  if (stage === "won") return "deal";
  if (stage === "lost") return "lost";
  return "in_progress";
}

export function buildWorkflowRail(options: { stage: string; requirement: StructuredRequirementRecord | null; rfqs: SupplierRfqRecord[]; responses: SupplierResponseRecord[]; preferredResponse: SupplierResponseRecord | null; quotes: QuoteRecord[]; }): WorkflowRailStep[] {
  const stepOrder = ["new", "in_progress", "deal", "lost"];
  const currentKey = getRailStepKey(options.stage);
  const currentIndex = stepOrder.indexOf(currentKey);
  const hasSentQuote = options.quotes.some((quote) => quote.status === "sent");
  const unlocked: Record<string, boolean> = {
    new: true,
    in_progress: true,
    deal: hasSentQuote || options.stage === "won",
    lost: true,
  };
  const labels: Record<string, string> = {
    new: "New",
    in_progress: "In progress",
    deal: "Deal",
    lost: "Lost",
  };
  return stepOrder.map((key, index) => {
    let status: WorkflowRailStep["status"];
    if (index < currentIndex) status = "complete";
    else if (index === currentIndex) status = "current";
    else status = unlocked[key] ? "upcoming" : "locked";
    return { key, label: labels[key], status };
  });
}

export function resolveNextActionState(options: { opportunityId: string; stage: string; requirement: StructuredRequirementRecord | null; rfqs: SupplierRfqRecord[]; responses: SupplierResponseRecord[]; preferredResponse: SupplierResponseRecord | null; quotes: QuoteRecord[]; }): NextActionState {
  const sentRfqs = options.rfqs.filter((rfq) => rfq.status === "sent");
  const sentQuote = options.quotes.find((quote) => quote.status === "sent") ?? null;
  const latestQuote = options.quotes[0] ?? null;
  if (options.stage === "won") return { title: "Deal won", description: "The opportunity is closed as won. Review the commercial history and make sure fulfilment or handoff is covered.", ctaLabel: "Open activity", ctaHref: `/app/opportunities/${options.opportunityId}?tab=activity`, blockers: [], section: "activity" };
  if (options.stage === "lost") return { title: "Deal lost", description: "The opportunity is closed as lost. Capture the final context clearly so the team can learn from it later.", ctaLabel: "Review activity", ctaHref: `/app/opportunities/${options.opportunityId}?tab=activity`, blockers: [], section: "activity" };
  if (!options.requirement?.cleaned_summary) return { title: "Structure the requirement", description: "Turn the inbound enquiry into a usable brief before you prepare anything for the supplier.", ctaLabel: "Review requirement", ctaHref: `/app/opportunities/${options.opportunityId}?tab=requirement`, blockers: ["A cleaned supplier-ready summary is still missing."], section: "requirement" };
  if (options.rfqs.length === 0) return { title: "Prepare the supplier handoff", description: "The brief is ready. Choose the supplier and prepare the WhatsApp-ready message.", ctaLabel: "Open supplier handoff", ctaHref: `/app/opportunities/${options.opportunityId}?tab=rfqs`, blockers: ["No supplier message draft has been created yet."], section: "suppliers", supplierMode: "rfqs" };
  if (sentRfqs.length === 0) return { title: "Send the supplier message", description: "You have a draft ready. Copy it into WhatsApp and mark it sent once the supplier has it.", ctaLabel: "Open supplier message", ctaHref: `/app/opportunities/${options.opportunityId}?tab=rfqs`, blockers: ["A supplier message draft exists, but it has not been marked sent yet."], section: "suppliers", supplierMode: "rfqs" };
  if (options.responses.length === 0) return { title: "Capture the supplier reply", description: "Once the supplier answers on WhatsApp, paste the reply in and record the commercial numbers.", ctaLabel: "Log supplier reply", ctaHref: `/app/opportunities/${options.opportunityId}?tab=responses`, blockers: ["No supplier replies are logged yet."], section: "suppliers", supplierMode: "responses" };
  if (!options.preferredResponse) return { title: "Choose the supplier basis", description: "Before you draft the customer email, pick the supplier reply that should drive your pricing.", ctaLabel: "Review supplier replies", ctaHref: `/app/opportunities/${options.opportunityId}?tab=responses`, blockers: ["No preferred supplier reply has been selected."], section: "suppliers", supplierMode: "responses" };
  if (options.quotes.length === 0) return { title: "Draft the customer response", description: "Use the preferred supplier reply to work out your sell price and save the customer email draft.", ctaLabel: "Open customer email draft", ctaHref: `/app/opportunities/${options.opportunityId}?tab=quotes`, blockers: [], section: "quote" };
  if (!sentQuote) return { title: "Send the customer email", description: "The pricing draft exists. Finalise the customer-facing email and mark it sent when it goes out.", ctaLabel: "Open customer draft", ctaHref: `/app/opportunities/${options.opportunityId}?tab=quotes`, blockers: latestQuote ? ["The current customer draft is still marked as internal only."] : [], section: "quote" };
  return { title: "Follow up and record the outcome", description: "The customer quote has gone out. Follow up manually and close the opportunity once the result is clear.", ctaLabel: "Open activity", ctaHref: `/app/opportunities/${options.opportunityId}?tab=activity`, blockers: ["The next update should be a follow-up note or the final won/lost result."], section: "activity" };
}

export function resolveWorkspaceSection(tab: string | undefined, fallback: Exclude<WorkspaceSection, "focus">): WorkspaceSection {
  switch (tab) {
    case "requirement": return "requirement";
    case "supplier":
    case "rfqs":
    case "responses": return "suppliers";
    case "customer":
    case "quotes": return "quote";
    case "activity": return "activity";
    case "source": return "source";
    case "overview": return "focus";
    default: return fallback;
  }
}

export function getWorkspaceViewLabel(section: WorkspaceSection) {
  switch (section) {
    case "focus": return "Focus";
    case "requirement": return "Requirement";
    case "suppliers": return "Supplier handoff";
    case "quote": return "Customer draft";
    case "activity": return "Activity";
    case "source": return "Source data";
  }
}
