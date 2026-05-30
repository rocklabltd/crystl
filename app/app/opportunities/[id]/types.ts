export type PageParams = { id: string };
export type SearchParams = { tab?: string; saved?: string; error?: string; reason?: string; rfqId?: string; supplierId?: string };

export type ContactRecord = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  country: string | null;
};

export type RequestRecord = {
  id: string;
  source: string;
  status: string;
  submitted_at: string;
  raw_payload_json: Record<string, unknown>;
};

export type StructuredRequirementRecord = {
  product_type: string | null;
  format: string | null;
  target_benefit: string | null;
  market: string | null;
  quantity_units: number | null;
  pack_size: string | null;
  packaging_type: string | null;
  formulation_support_needed: boolean | null;
  target_positioning: string | null;
  timeline: string | null;
  cleaned_summary: string | null;
  requirement_json: Record<string, unknown> | null;
};

export type SupplierRfqRecord = {
  id: string;
  supplier_id: string | null;
  supplier_name: string;
  supplier_contact_name: string | null;
  supplier_contact_method: "email" | "whatsapp" | "alibaba" | null;
  supplier_contact_value: string | null;
  supplier_email: string | null;
  rfq_subject: string | null;
  rfq_body: string | null;
  status: string;
  sent_at: string | null;
  created_at: string;
};

export type SupplierDirectoryRecord = {
  id: string;
  name: string;
  contact_name: string | null;
  contact_method: "email" | "whatsapp" | "alibaba";
  contact_value: string;
  notes: string | null;
};

export type SupplierResponseRecord = {
  id: string;
  supplier_rfq_id: string;
  moq: number | null;
  unit_price: number | null;
  currency: string;
  tooling_cost: number | null;
  formulation_cost: number | null;
  lead_time_days: number | null;
  shipping_notes?: string | null;
  compliance_notes?: string | null;
  response_notes: string | null;
  raw_response_text?: string | null;
  selected_for_quote: boolean;
  received_at: string | null;
};

export type QuoteRecord = {
  id: string;
  quote_number: string;
  version_number: number;
  title: string;
  currency: string;
  unit_price: number | null;
  moq: number | null;
  estimated_lead_time_days?: number | null;
  status: string;
  valid_until: string | null;
  quote_notes?: string | null;
  sent_at: string | null;
};

export type ActivityRecord = {
  id: string;
  activity_type: string;
  activity_text: string;
  created_at: string;
};

export type WorkspaceSection = 'focus' | 'requirement' | 'suppliers' | 'quote' | 'activity' | 'source';
export type SupplierWorkspaceMode = 'rfqs' | 'responses';
export type FormAction = (formData: FormData) => void | Promise<void>;

export type FlashMessage = {
  tone: 'success' | 'error';
  text: string;
};

export type PricingGuidance = {
  currency: string;
  responseMoq: number;
  toolingCost: number;
  formulationCost: number;
  supplierUnitCost: number;
  landedUnitCost: number;
  marginTargets: Array<{
    marginPercent: number;
    sellPrice: number;
    grossProfit: number;
  }>;
};

export type NextActionState = {
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  blockers: string[];
  section: Exclude<WorkspaceSection, 'focus'>;
  supplierMode?: SupplierWorkspaceMode;
};

export type WorkflowRailStep = {
  key: string;
  label: string;
  status: 'complete' | 'current' | 'upcoming' | 'locked';
};
