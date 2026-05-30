import type {
  ActivityRecord,
  ContactRecord,
  FormAction,
  NextActionState,
  PricingGuidance,
  QuoteRecord,
  RequestRecord,
  StructuredRequirementRecord,
  SupplierDirectoryRecord,
  SupplierResponseRecord,
  SupplierRfqRecord,
  WorkspaceSection,
} from "../types";
import { OpportunityActivityPanel } from "./OpportunityActivityPanel";
import { OpportunityFocusPanel } from "./OpportunityFocusPanel";
import { OpportunityNextActionPanel } from "./OpportunityNextActionPanel";
import { OpportunityQuotePanel } from "./OpportunityQuotePanel";
import { OpportunityRequirementPanel } from "./OpportunityRequirementPanel";
import { OpportunitySourcePanel } from "./OpportunitySourcePanel";
import { OpportunitySuppliersPanel } from "./OpportunitySuppliersPanel";

export function OpportunityWorkspace({
  opportunityId,
  opportunityTitle,
  activeSection,
  contact,
  request,
  requirement,
  suppliers,
  selectedSupplier,
  rfqs,
  responses,
  quotes,
  activity,
  selectedRfqId,
  supplierReplyPromptPack,
  defaultQuoteItems,
  preferredResponse,
  pricingGuidance,
  preferredSellPrice,
  customerEmailPromptPack,
  nextAction,
  workspaceDefaultCurrency,
  saveRequirement,
  createResponse,
  createQuote,
}: {
  opportunityId: string;
  opportunityTitle: string;
  activeSection: WorkspaceSection;
  contact: ContactRecord | null;
  request: RequestRecord | null;
  requirement: StructuredRequirementRecord | null;
  suppliers: SupplierDirectoryRecord[];
  selectedSupplier: SupplierDirectoryRecord | null;
  rfqs: SupplierRfqRecord[];
  responses: SupplierResponseRecord[];
  quotes: QuoteRecord[];
  activity: ActivityRecord[];
  selectedRfqId: string;
  supplierReplyPromptPack: string;
  defaultQuoteItems: string;
  preferredResponse: SupplierResponseRecord | null;
  pricingGuidance: PricingGuidance | null;
  preferredSellPrice: PricingGuidance["marginTargets"][number] | null;
  customerEmailPromptPack: string;
  nextAction: NextActionState;
  workspaceDefaultCurrency: string | null;
  saveRequirement: FormAction;
  createResponse: FormAction;
  createQuote: FormAction;
}) {
  const resolvedSection = activeSection;
  return (
    <section className="space-y-4">
      {resolvedSection === 'focus' ? (
        <div className="space-y-6">
          <OpportunityNextActionPanel nextAction={nextAction} />
          <OpportunityFocusPanel opportunityId={opportunityId} contact={contact} requirement={requirement} rfqs={rfqs} responses={responses} quotes={quotes} />
        </div>
      ) : null}
      {resolvedSection === 'requirement' ? <OpportunityRequirementPanel request={request} requirement={requirement} saveRequirement={saveRequirement} /> : null}
      {resolvedSection === 'suppliers' ? <OpportunitySuppliersPanel workspaceDefaultCurrency={workspaceDefaultCurrency} suppliers={suppliers} selectedSupplier={selectedSupplier} rfqs={rfqs} responses={responses} selectedRfqId={selectedRfqId} supplierReplyPromptPack={supplierReplyPromptPack} createResponse={createResponse} /> : null}
      {resolvedSection === 'quote' ? <OpportunityQuotePanel opportunityId={opportunityId} opportunityTitle={opportunityTitle} workspaceDefaultCurrency={workspaceDefaultCurrency} preferredResponse={preferredResponse} pricingGuidance={pricingGuidance} preferredSellPrice={preferredSellPrice} customerEmailPromptPack={customerEmailPromptPack} defaultQuoteItems={defaultQuoteItems} createQuote={createQuote} quotes={quotes} /> : null}
      {resolvedSection === 'source' ? <OpportunitySourcePanel request={request} /> : null}
      {resolvedSection === 'activity' ? <OpportunityActivityPanel activity={activity} /> : null}
    </section>
  );
}
