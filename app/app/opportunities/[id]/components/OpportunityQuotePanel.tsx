import Link from "next/link";

import CopyTextButton from "../CopyTextButton";
import { formatCurrency } from "../detail-helpers";
import type { FormAction, PricingGuidance, QuoteRecord, SupplierResponseRecord } from "../types";

export function OpportunityQuotePanel({
  opportunityId,
  opportunityTitle,
  workspaceDefaultCurrency,
  preferredResponse,
  pricingGuidance,
  preferredSellPrice,
  customerEmailPromptPack,
  defaultQuoteItems,
  createQuote,
  quotes,
}: {
  opportunityId: string;
  opportunityTitle: string;
  workspaceDefaultCurrency: string | null;
  preferredResponse: SupplierResponseRecord | null;
  pricingGuidance: PricingGuidance | null;
  preferredSellPrice: PricingGuidance["marginTargets"][number] | null;
  customerEmailPromptPack: string;
  defaultQuoteItems: string;
  createQuote: FormAction;
  quotes: QuoteRecord[];
}) {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-black/8 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">ChatGPT support</p>
        <h2 className="mt-2 text-xl font-semibold text-neutral-950">Customer email prompt pack</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Copy this into ChatGPT when you want help drafting the customer-facing email from the supplier reply and your pricing.
        </p>
        <div className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-neutral-900">Prompt pack</p>
            <CopyTextButton text={customerEmailPromptPack} label="Copy email prompt" />
          </div>
          <textarea
            readOnly
            value={customerEmailPromptPack}
            className="mt-4 min-h-56 w-full rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-800"
          />
        </div>
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Pricing helper</p>
        <h2 className="mt-2 text-xl font-semibold text-neutral-950">Turn supplier cost into a customer sell price</h2>
        {!pricingGuidance || !preferredResponse ? (
          <p className="mt-3 text-sm text-neutral-600">
            Choose a preferred supplier reply first and the pricing helper will appear here.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl bg-[#faf7f2] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Supplier unit cost</p>
                <p className="mt-2 text-sm font-medium text-neutral-950">
                  {formatCurrency(pricingGuidance.currency, pricingGuidance.supplierUnitCost)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#faf7f2] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">One-off costs</p>
                <p className="mt-2 text-sm font-medium text-neutral-950">
                  {formatCurrency(pricingGuidance.currency, pricingGuidance.toolingCost + pricingGuidance.formulationCost)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#faf7f2] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Landed unit cost</p>
                <p className="mt-2 text-sm font-medium text-neutral-950">
                  {formatCurrency(pricingGuidance.currency, pricingGuidance.landedUnitCost)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#faf7f2] p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Supplier MOQ</p>
                <p className="mt-2 text-sm font-medium text-neutral-950">{pricingGuidance.responseMoq}</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {pricingGuidance.marginTargets.map((target) => (
                <div
                  key={target.marginPercent}
                  className={[
                    "rounded-2xl border p-4",
                    preferredSellPrice?.marginPercent === target.marginPercent
                      ? "border-black/20 bg-neutral-950 text-white"
                      : "border-black/8 bg-white text-neutral-900",
                  ].join(" ")}
                >
                  <p className="text-xs uppercase tracking-[0.16em] opacity-70">{target.marginPercent}% margin</p>
                  <p className="mt-2 text-lg font-semibold">
                    {formatCurrency(pricingGuidance.currency, target.sellPrice)}
                  </p>
                  <p className="mt-1 text-sm opacity-80">
                    Gross profit {formatCurrency(pricingGuidance.currency, target.grossProfit)}
                  </p>
                  {preferredSellPrice?.marginPercent === target.marginPercent ? (
                    <p className="mt-3 text-xs uppercase tracking-[0.16em] opacity-70">Suggested default</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Customer pricing draft</p>
        <h2 className="mt-2 text-xl font-semibold text-neutral-950">Work out the sell price and save the email draft</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Use the preferred supplier reply as the basis, then save the price and the customer email draft you plan to send manually.
        </p>
        {!preferredResponse ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Choose a preferred supplier reply before creating the customer pricing draft.
          </div>
        ) : (
          <form action={createQuote} className="mt-5 grid gap-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="md:col-span-2">
                <label htmlFor="quote_title" className="block text-sm font-medium text-neutral-800">Customer draft title</label>
                <input id="quote_title" name="title" defaultValue={opportunityTitle} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" required />
              </div>
              <div>
                <label htmlFor="quote_currency" className="block text-sm font-medium text-neutral-800">Currency</label>
                <input id="quote_currency" name="currency" defaultValue={preferredResponse.currency || workspaceDefaultCurrency || "GBP"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" required />
              </div>
              <div>
                <label htmlFor="quote_status" className="block text-sm font-medium text-neutral-800">Status</label>
                <select id="quote_status" name="status" defaultValue="draft" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3">
                  <option value="draft">Internal draft</option>
                  <option value="sent">Sent to customer</option>
                </select>
              </div>
              <div>
                <label htmlFor="quote_price" className="block text-sm font-medium text-neutral-800">Unit price</label>
                <input
                  id="quote_price"
                  name="unit_price"
                  type="number"
                  step="0.01"
                  defaultValue={preferredSellPrice ? preferredSellPrice.sellPrice.toFixed(2) : ""}
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3"
                />
              </div>
              <div>
                <label htmlFor="quote_moq" className="block text-sm font-medium text-neutral-800">MOQ</label>
                <input id="quote_moq" name="moq" type="number" defaultValue={preferredResponse.moq?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
              </div>
              <div>
                <label htmlFor="quote_lead_time" className="block text-sm font-medium text-neutral-800">Lead time days</label>
                <input id="quote_lead_time" name="estimated_lead_time_days" type="number" defaultValue={preferredResponse.lead_time_days?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
              </div>
              <div>
                <label htmlFor="quote_valid_until" className="block text-sm font-medium text-neutral-800">Valid until</label>
                <input id="quote_valid_until" name="valid_until" type="date" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="included_items" className="block text-sm font-medium text-neutral-800">Included items</label>
                <textarea id="included_items" name="included_items" defaultValue={defaultQuoteItems} className="mt-1 min-h-32 w-full rounded-xl border border-neutral-200 px-4 py-3" />
              </div>
              <div>
                <label htmlFor="assumptions" className="block text-sm font-medium text-neutral-800">Assumptions</label>
                <textarea id="assumptions" name="assumptions" defaultValue="Final price subject to formula confirmation" className="mt-1 min-h-32 w-full rounded-xl border border-neutral-200 px-4 py-3" />
              </div>
            </div>
            <div>
              <label htmlFor="quote_notes" className="block text-sm font-medium text-neutral-800">Customer email draft / notes</label>
              <textarea id="quote_notes" name="quote_notes" className="mt-1 min-h-40 w-full rounded-xl border border-neutral-200 px-4 py-3" placeholder="Paste the customer email draft you want to send, or keep internal notes here." />
            </div>
            <button type="submit" className="inline-flex w-fit rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white">
              Save customer draft
            </button>
          </form>
        )}
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Customer draft history</p>
        <h2 className="mt-2 text-xl font-semibold text-neutral-950">Saved pricing drafts and emails</h2>
        <div className="mt-5 space-y-4">
          {quotes.length ? quotes.map((quote) => (
            <div key={quote.id} className="rounded-2xl border border-black/8 p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-neutral-950">{quote.quote_number}</p>
                  <p className="mt-1 text-sm text-neutral-600">{quote.title}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Link href={`/app/opportunities/${opportunityId}/quotes/${quote.id}`} className="text-sm text-neutral-600 underline underline-offset-4">Edit</Link>
                  <span className="rounded-full border border-black/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-neutral-700">{quote.status}</span>
                </div>
              </div>
              <div className="mt-4 grid gap-3 text-sm text-neutral-700 md:grid-cols-4">
                <p>Version: V{quote.version_number}</p>
                <p>Price: {quote.unit_price ? `${quote.currency} ${quote.unit_price}` : "Not set"}</p>
                <p>MOQ: {quote.moq || "Not set"}</p>
                <p>Valid until: {quote.valid_until || "Not set"}</p>
              </div>
              {quote.quote_notes ? (
                <div className="mt-4 rounded-2xl bg-[#faf7f2] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Customer email draft / notes</p>
                    <CopyTextButton text={quote.quote_notes} label="Copy email draft" />
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-700">{quote.quote_notes}</p>
                </div>
              ) : null}
            </div>
          )) : <p className="text-sm text-neutral-600">No customer drafts created yet.</p>}
        </div>
      </section>
    </div>
  );
}
