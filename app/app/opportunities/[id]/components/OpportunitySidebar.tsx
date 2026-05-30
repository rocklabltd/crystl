import Link from "next/link";

import { contactName, formatCurrency, formatDate, humanize } from "../detail-helpers";
import type {
  ActivityRecord,
  ContactRecord,
  PricingGuidance,
  QuoteRecord,
  RequestRecord,
  StructuredRequirementRecord,
  SupplierResponseRecord,
} from "../types";

export function OpportunitySidebar({
  opportunityId,
  contact,
  request,
  requirement,
  preferredResponse,
  pricingGuidance,
  preferredSellPrice,
  latestQuote,
  recentActivity,
}: {
  opportunityId: string;
  contact: ContactRecord | null;
  request: RequestRecord | null;
  requirement: StructuredRequirementRecord | null;
  preferredResponse: SupplierResponseRecord | null;
  pricingGuidance: PricingGuidance | null;
  preferredSellPrice: PricingGuidance['marginTargets'][number] | null;
  latestQuote: QuoteRecord | null;
  recentActivity: ActivityRecord[];
}) {
  const briefSummary =
    requirement?.cleaned_summary ||
    request?.raw_payload_json?.extra_notes?.toString() ||
    request?.raw_payload_json?.product_goal?.toString() ||
    "No concise request summary yet.";

  return (
    <aside className="space-y-4 xl:sticky xl:top-28 xl:self-start">
      <section className="rounded-3xl border border-black/8 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Contact</p>
        <div className="mt-3 space-y-2 text-sm text-neutral-600">
          <p className="font-medium text-neutral-950">{contactName(contact)}</p>
          <p>{contact?.company_name || "No company added"}</p>
          <p>{contact?.email || "No email added"}</p>
          <p>{contact?.phone || "No phone added"}</p>
        </div>
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Brief summary</p>
        <p className="mt-3 text-sm leading-6 text-neutral-700">{briefSummary}</p>
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Commercial snapshot</p>
            <p className="mt-2 text-sm font-medium text-neutral-950">{preferredResponse ? "Preferred supplier reply selected" : "Waiting for preferred supplier reply"}</p>
          </div>
          <Link href={`/app/opportunities/${opportunityId}?tab=quotes`} className="text-sm text-neutral-600 underline underline-offset-4">
            Customer draft
          </Link>
        </div>
        <div className="mt-4 space-y-3 text-sm text-neutral-700">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Preferred response</p>
            <p className="mt-1">{preferredResponse ? `${preferredResponse.currency} ${preferredResponse.unit_price ?? "-"}` : "Not selected"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Suggested sell price</p>
            <p className="mt-1">{pricingGuidance && preferredSellPrice ? formatCurrency(pricingGuidance.currency, preferredSellPrice.sellPrice) : "Not available"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Latest customer draft</p>
            <p className="mt-1">{latestQuote ? `${latestQuote.quote_number} (${latestQuote.status})` : "No customer draft yet"}</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Recent activity</p>
            <p className="mt-2 text-sm text-neutral-700">Latest changes only.</p>
          </div>
          <Link href={`/app/opportunities/${opportunityId}?tab=activity`} className="text-sm text-neutral-600 underline underline-offset-4">
            View all
          </Link>
        </div>
        <div className="mt-4 space-y-4">
          {recentActivity.length ? recentActivity.map((entry) => (
            <div key={entry.id} className="border-l-2 border-neutral-200 pl-4">
              <p className="text-sm font-medium text-neutral-900">{entry.activity_text}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-neutral-500">{humanize(entry.activity_type)} - {formatDate(entry.created_at)}</p>
            </div>
          )) : <p className="text-sm text-neutral-600">No activity logged for this opportunity yet.</p>}
        </div>
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-5">
        <details>
          <summary className="cursor-pointer list-none text-sm font-medium text-neutral-900">Source data</summary>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-neutral-600">
            <span>Submitted {formatDate(request?.submitted_at)}</span>
            <span>{request?.source || "Unknown source"}</span>
            <span>{request?.status || "Unknown status"}</span>
          </div>
          <div className="mt-4 grid gap-3">
            {Object.entries(request?.raw_payload_json ?? {}).map(([key, value]) => (
              <div key={key} className="rounded-2xl bg-[#faf7f2] p-3">
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">{humanize(key)}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-800">{typeof value === "object" ? JSON.stringify(value, null, 2) : String(value || "-")}</p>
              </div>
            ))}
          </div>
        </details>
      </section>
    </aside>
  );
}

