import Link from "next/link";

import CopyTextButton from "../CopyTextButton";
import { formatDate } from "../detail-helpers";
import type {
  SupplierDirectoryRecord,
  SupplierResponseRecord,
  SupplierRfqRecord,
} from "../types";

export function OpportunitySuppliersPanel({
  workspaceDefaultCurrency,
  suppliers,
  selectedSupplier,
  rfqs,
  responses,
  selectedRfqId,
  supplierReplyPromptPack,
  createResponse,
}: {
  workspaceDefaultCurrency: string | null;
  suppliers: SupplierDirectoryRecord[];
  selectedSupplier: SupplierDirectoryRecord | null;
  rfqs: SupplierRfqRecord[];
  responses: SupplierResponseRecord[];
  selectedRfqId: string;
  supplierReplyPromptPack: string;
  createResponse: (formData: FormData) => void | Promise<void>;
}) {
  const activeRfq = selectedRfqId ? rfqs.find((rfq) => rfq.id === selectedRfqId) ?? null : rfqs[0] ?? null;
  const latestResponse = responses[0] ?? null;

  if (!rfqs.length) {
    return (
      <section className="rounded-3xl border border-dashed border-black/12 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Supplier handoff</p>
        <h2 className="mt-2 text-xl font-semibold text-neutral-950">No supplier thread yet</h2>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">
          Once you have a supplier thread saved for this opportunity, this page can just hold the supplier reply and your ChatGPT prompt.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/app/suppliers" className="inline-flex rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium text-neutral-900">
            Open suppliers
          </Link>
          {selectedSupplier ? (
            <p className="self-center text-sm text-neutral-600">
              Current supplier: {selectedSupplier.name}
            </p>
          ) : suppliers.length ? null : (
            <p className="self-center text-sm text-neutral-600">
              Save a supplier first.
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-black/8 bg-white p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Supplier reply</p>
            <h2 className="mt-2 text-xl font-semibold text-neutral-950">Log the supplier reply</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Paste the reply here, save it, then use the button below to copy the ChatGPT prompt.
            </p>
          </div>
          <CopyTextButton text={supplierReplyPromptPack} label="Copy ChatGPT prompt" />
        </div>

        <div className="mt-5 rounded-2xl border border-neutral-200 bg-[#faf7f2] px-4 py-4 text-sm text-neutral-700">
          <p className="font-medium text-neutral-950">{activeRfq?.supplier_name || "Supplier thread"}</p>
          <p className="mt-1">{activeRfq?.supplier_contact_name || "No contact name saved"}</p>
          <p className="mt-2 text-neutral-600">
            Save the supplier reply first. The prompt button will copy a ready-to-use ChatGPT prompt based on the latest saved reply.
          </p>
        </div>

        <form action={createResponse} className="mt-5 grid gap-4">
          <input type="hidden" name="supplier_rfq_id" value={activeRfq?.id || ""} />
          <input type="hidden" name="currency" value={workspaceDefaultCurrency || "GBP"} />
          <input type="hidden" name="selected_for_quote" value="true" />
          <input type="hidden" name="moq" value="" />
          <input type="hidden" name="unit_price" value="" />
          <input type="hidden" name="tooling_cost" value="" />
          <input type="hidden" name="formulation_cost" value="" />
          <input type="hidden" name="lead_time_days" value="" />
          <input type="hidden" name="shipping_notes" value="" />
          <input type="hidden" name="compliance_notes" value="" />
          <input type="hidden" name="response_notes" value="" />

          <div>
            <label htmlFor="raw_response_text" className="block text-sm font-medium text-neutral-800">
              Raw supplier reply
            </label>
            <textarea
              id="raw_response_text"
              name="raw_response_text"
              className="mt-1 min-h-48 w-full rounded-xl border border-neutral-200 px-4 py-3"
              placeholder="Paste the supplier's WhatsApp reply here."
              defaultValue=""
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" className="inline-flex w-fit rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white">
              Save supplier reply
            </button>
            {latestResponse ? (
              <p className="self-center text-sm text-neutral-600">
                Latest saved reply: {formatDate(latestResponse.received_at)}
              </p>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}
