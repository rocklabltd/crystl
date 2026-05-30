import Link from "next/link";

import { contactName, humanize } from "../detail-helpers";
import type {
  ContactRecord,
  QuoteRecord,
  StructuredRequirementRecord,
  SupplierResponseRecord,
  SupplierRfqRecord,
} from "../types";

function formatMoney(currency: string, amount: number | null) {
  if (amount == null) {
    return "Not set";
  }

  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function OpportunityFocusPanel({
  opportunityId,
  contact,
  requirement,
  rfqs,
  responses,
  quotes,
}: {
  opportunityId: string;
  contact: ContactRecord | null;
  requirement: StructuredRequirementRecord | null;
  rfqs: SupplierRfqRecord[];
  responses: SupplierResponseRecord[];
  quotes: QuoteRecord[];
}) {
  const latestQuote = quotes[0] ?? null;
  const preferredResponse = responses.find((response) => response.selected_for_quote) ?? null;

  return (
    <section className="rounded-3xl border border-black/8 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">CRM view</p>
      <h2 className="mt-2 text-xl font-semibold text-neutral-950">
        Customer and opportunity summary
      </h2>
      <p className="mt-2 text-sm text-neutral-600">
        Use this page to understand the relationship quickly, then jump into the working tabs above.
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-[#faf7f2] p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Customer</p>
          <p className="mt-2 text-sm font-medium text-neutral-950">{contactName(contact)}</p>
          <p className="mt-1 text-sm text-neutral-600">{contact?.company_name || "No company yet"}</p>
          <p className="mt-1 text-sm text-neutral-600">{contact?.email || "No email on file"}</p>
        </div>
        <div className="rounded-2xl bg-[#faf7f2] p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Brief</p>
          <p className="mt-2 text-sm font-medium text-neutral-950">
            {requirement?.product_type || "Needs review"}
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            {requirement?.cleaned_summary || "No cleaned summary yet"}
          </p>
        </div>
        <div className="rounded-2xl bg-[#faf7f2] p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Supplier basis</p>
          <p className="mt-2 text-sm font-medium text-neutral-950">
            {preferredResponse
              ? formatMoney(preferredResponse.currency, preferredResponse.unit_price)
              : "Not chosen"}
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            {rfqs.length} supplier messages · {responses.length} supplier replies
          </p>
        </div>
        <div className="rounded-2xl bg-[#faf7f2] p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
            Latest customer draft
          </p>
          <p className="mt-2 text-sm font-medium text-neutral-950">
            {latestQuote?.quote_number || "No draft yet"}
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            {latestQuote ? humanize(latestQuote.status) : "Waiting for customer draft"}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {contact ? (
          <Link
            href={`/app/contacts/${contact.id}`}
            className="inline-flex rounded-xl border border-black/10 px-4 py-3 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
          >
            Open customer record
          </Link>
        ) : null}
        <Link
          href={`/app/opportunities/${opportunityId}?tab=requirement`}
          className="inline-flex rounded-xl border border-black/10 px-4 py-3 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
        >
          Open brief
        </Link>
        <Link
          href={`/app/opportunities/${opportunityId}?tab=source`}
          className="inline-flex rounded-xl border border-black/10 px-4 py-3 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
        >
          View source data
        </Link>
      </div>
    </section>
  );
}
