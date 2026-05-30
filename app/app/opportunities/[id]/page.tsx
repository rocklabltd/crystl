import { notFound } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import {
  createSupplierResponseAction,
  createCustomerQuoteAction,
  deleteOpportunityAction,
  saveOpportunityDealAmountAction,
  saveStructuredRequirementAction,
  saveOpportunityNotesAction,
  updateOpportunityWorkflowAction,
} from "./actions";
import {
  buildCustomerEmailPromptPack,
  buildPricingGuidance,
  buildSupplierReplyPromptPack,
  getFlashMessage,
  resolveNextActionState,
  resolveWorkspaceSection,
} from "./detail-helpers";
import type {
  ActivityRecord,
  ContactRecord,
  PageParams,
  QuoteRecord,
  RequestRecord,
  SearchParams,
  StructuredRequirementRecord,
  SupplierDirectoryRecord,
  SupplierResponseRecord,
  SupplierRfqRecord,
} from "./types";
import { OpportunityHeader } from "./components/OpportunityHeader";
import { OpportunityWorkspace } from "./components/OpportunityWorkspace";

export default async function OpportunityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<SearchParams>;
}) {
  const { workspace, membership } = await requireWorkspaceContext();
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const flashMessage = getFlashMessage(
    resolvedSearchParams.error,
    resolvedSearchParams.saved,
    resolvedSearchParams.reason ? decodeURIComponent(resolvedSearchParams.reason) : undefined,
  );

  const supabase = await createSupabaseServerComponentClient();
  const { data: opportunity, error: opportunityError } = await supabase
    .from("opportunities")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .single();

  if (opportunityError || !opportunity) notFound();

  const [contactResult, requestResult, requirementResult, rfqsResult, quotesResult, activityResult, suppliersResult] = await Promise.all([
    opportunity.contact_id
      ? supabase
          .from("contacts")
          .select("id, first_name, last_name, email, phone, company_name, country")
          .eq("id", opportunity.contact_id)
          .single()
      : Promise.resolve({ data: null }),
    opportunity.request_id
      ? supabase
          .from("requests")
          .select("id, source, status, submitted_at, raw_payload_json")
          .eq("id", opportunity.request_id)
          .single()
      : Promise.resolve({ data: null }),
    supabase
      .from("structured_requirements")
      .select("product_type, format, target_benefit, market, quantity_units, pack_size, packaging_type, formulation_support_needed, target_positioning, timeline, cleaned_summary, requirement_json")
      .eq("opportunity_id", opportunity.id)
      .maybeSingle(),
    supabase
      .from("supplier_rfqs")
      .select("id, supplier_id, supplier_name, supplier_contact_name, supplier_contact_method, supplier_contact_value, supplier_email, rfq_subject, rfq_body, status, sent_at, created_at")
      .eq("opportunity_id", opportunity.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("customer_quotes")
      .select("id, quote_number, version_number, title, currency, unit_price, moq, estimated_lead_time_days, status, valid_until, quote_notes, sent_at")
      .eq("opportunity_id", opportunity.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("activity_logs")
      .select("id, activity_type, activity_text, created_at")
      .eq("workspace_id", workspace.id)
      .eq("opportunity_id", opportunity.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("suppliers")
      .select("id, name, contact_name, contact_method, contact_value, notes")
      .eq("workspace_id", workspace.id)
      .order("name", { ascending: true }),
  ]);

  const contact = (contactResult.data ?? null) as ContactRecord | null;
  const request = (requestResult.data ?? null) as RequestRecord | null;
  const requirement = (requirementResult.data ?? null) as StructuredRequirementRecord | null;
  const rfqs = (rfqsResult.data ?? []) as SupplierRfqRecord[];
  const quotes = (quotesResult.data ?? []) as QuoteRecord[];
  const activity = (activityResult.data ?? []) as ActivityRecord[];
  const suppliers = (suppliersResult.data ?? []) as SupplierDirectoryRecord[];
  const rfqIds = rfqs.map((rfq) => rfq.id);
  const responsesResult = rfqIds.length
    ? await supabase
        .from("supplier_responses")
        .select("id, supplier_rfq_id, moq, unit_price, currency, tooling_cost, formulation_cost, lead_time_days, shipping_notes, compliance_notes, response_notes, raw_response_text, selected_for_quote, received_at")
        .in("supplier_rfq_id", rfqIds)
        .order("received_at", { ascending: false })
    : { data: [] as SupplierResponseRecord[] };
  const responses = (responsesResult.data ?? []) as SupplierResponseRecord[];
  const linkedSupplierId = rfqs.find((rfq) => rfq.supplier_id)?.supplier_id ?? null;
  const selectedSupplier =
    suppliers.find((supplier) => supplier.id === resolvedSearchParams.supplierId) ??
    suppliers.find((supplier) => supplier.id === linkedSupplierId) ??
    suppliers[0] ??
    null;
  const preferredResponse = responses.find((response) => response.selected_for_quote) ?? null;
  const pricingGuidance = buildPricingGuidance(preferredResponse);
  const preferredSellPrice = pricingGuidance?.marginTargets[1] ?? pricingGuidance?.marginTargets[0] ?? null;
  const defaultQuoteItems = [
    "Custom formulation support",
    requirement?.product_type ? `${requirement.product_type} manufacturing` : null,
    requirement?.packaging_type ? `${requirement.packaging_type} packaging` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const nextAction = resolveNextActionState({
    opportunityId: opportunity.id,
    stage: opportunity.stage,
    requirement,
    rfqs,
    responses,
    preferredResponse,
    quotes,
  });
  const activeSection = resolveWorkspaceSection(resolvedSearchParams.tab, nextAction.section);
  const selectedRfqId = resolvedSearchParams.rfqId && rfqIds.includes(resolvedSearchParams.rfqId) ? resolvedSearchParams.rfqId : "";
  const latestSupplierReply = responses[0] ?? null;
  const supplierReplyPromptPack = buildSupplierReplyPromptPack(opportunity, requirement, request, latestSupplierReply);
  const customerEmailPromptPack = buildCustomerEmailPromptPack(
    opportunity,
    requirement,
    request,
    preferredResponse,
    preferredSellPrice?.sellPrice ?? null
  );

  const updateWorkflow = updateOpportunityWorkflowAction.bind(null, opportunity.id);
  const saveRequirement = saveStructuredRequirementAction.bind(null, opportunity.id);
  const saveNotes = saveOpportunityNotesAction.bind(null, opportunity.id);
  const saveDealAmount = saveOpportunityDealAmountAction.bind(null, opportunity.id);
  const createResponse = createSupplierResponseAction.bind(null, opportunity.id);
  const createQuote = createCustomerQuoteAction.bind(null, opportunity.id);
  const deleteOpportunity = membership.role === "viewer" ? null : deleteOpportunityAction.bind(null, opportunity.id);

  return (
    <div className="space-y-6 pb-10">
      <OpportunityHeader
        opportunityId={opportunity.id}
        title={opportunity.title}
        refCode={opportunity.ref_code}
        stage={opportunity.stage}
        contact={contact}
        request={request}
        requirement={requirement}
        nextAction={nextAction}
        updatedAt={opportunity.updated_at}
        defaultCurrency={workspace.default_currency || "GBP"}
        dealAmount={opportunity.deal_amount}
        activeSection={activeSection}
        internalNotes={opportunity.internal_notes}
        outcomeReason={opportunity.outcome_reason}
        saveNotes={saveNotes}
        saveDealAmount={saveDealAmount}
        updateWorkflow={updateWorkflow}
        deleteOpportunity={deleteOpportunity}
      />

      {flashMessage ? (
        <p
          className={[
            "rounded-2xl px-4 py-3 text-sm",
            flashMessage.tone === "success"
              ? "border border-green-200 bg-green-50 text-green-800"
              : "border border-red-200 bg-red-50 text-red-700",
          ].join(" ")}
        >
          {flashMessage.text}
        </p>
      ) : null}

      <OpportunityWorkspace
        opportunityId={opportunity.id}
        opportunityTitle={opportunity.title}
        activeSection={activeSection}
        contact={contact}
        request={request}
        requirement={requirement}
        suppliers={suppliers}
        selectedSupplier={selectedSupplier}
        rfqs={rfqs}
        responses={responses}
        quotes={quotes}
        activity={activity}
        selectedRfqId={selectedRfqId}
        supplierReplyPromptPack={supplierReplyPromptPack}
        defaultQuoteItems={defaultQuoteItems}
        preferredResponse={preferredResponse}
        pricingGuidance={pricingGuidance}
        preferredSellPrice={preferredSellPrice}
        customerEmailPromptPack={customerEmailPromptPack}
        nextAction={nextAction}
        workspaceDefaultCurrency={workspace.default_currency}
        saveRequirement={saveRequirement}
        createResponse={createResponse}
        createQuote={createQuote}
      />
    </div>
  );
}

