import Link from "next/link";
import { notFound } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import { duplicateSupplierRfqAction, markSupplierRfqSentAction, updateSupplierRfqAction } from "../../actions";

type PageParams = { id: string; rfqId: string };

type SearchParams = { error?: string; saved?: string };

function flashMessage(error?: string, saved?: string) {
  if (saved === "rfq_sent") {
    return { tone: "success", text: "Supplier message marked sent. Next step: capture the supplier reply." };
  }

  switch (error) {
    case "validation":
      return { tone: "error", text: "Please check the supplier message fields and try again." };
    case "save":
      return { tone: "error", text: "We could not save this supplier message." };
    default:
      return null;
  }
}

export default async function SupplierRfqEditPage({ params, searchParams }: { params: Promise<PageParams>; searchParams: Promise<SearchParams> }) {
  const { workspace } = await requireWorkspaceContext();
  const { id, rfqId } = await params;
  const resolvedSearchParams = await searchParams;
  const supabase = await createSupabaseServerComponentClient();

  const { data: rfq, error } = await supabase
    .from("supplier_rfqs")
    .select("id, supplier_id, supplier_name, supplier_contact_name, supplier_contact_method, supplier_contact_value, supplier_email, rfq_subject, rfq_body, status, sent_at")
    .eq("id", rfqId)
    .eq("opportunity_id", id)
    .single();

  if (error || !rfq) {
    notFound();
  }

  const supplierLocked = Boolean(rfq.supplier_id);
  const updateRfq = updateSupplierRfqAction.bind(null, id, rfq.id);
  const duplicateRfq = duplicateSupplierRfqAction.bind(null, id, rfq.id);
  const markSent = markSupplierRfqSentAction.bind(null, id, rfq.id);
  const message = flashMessage(resolvedSearchParams.error, resolvedSearchParams.saved);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-black/8 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href={`/app/opportunities/${id}?tab=rfqs`} className="text-sm text-neutral-500 underline underline-offset-4">Back to supplier handoff</Link>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">Supplier message</p>
          <h1 className="mt-2 text-3xl font-semibold text-neutral-950">Edit {rfq.supplier_name}</h1>
          <p className="mt-2 text-neutral-600">Workspace: {workspace.brand_name || workspace.name}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {rfq.status !== "sent" ? <form action={markSent}><button type="submit" className="inline-flex rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white">Mark message as sent</button></form> : <span className="inline-flex rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">Message already sent</span>}
          <form action={duplicateRfq}>
          <button type="submit" className="inline-flex rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-medium text-neutral-800">Duplicate as draft</button>
          </form>
        </div>
      </div>

      {message ? <p className={["mt-6 rounded-2xl px-4 py-3 text-sm", message.tone === "success" ? "border border-green-200 bg-green-50 text-green-800" : "border border-red-200 bg-red-50 text-red-700"].join(" ")}>{message.text}</p> : null}

      <section className="mt-6 rounded-3xl border border-black/8 bg-white p-6">
        <form action={updateRfq} className="grid gap-4">
          <input type="hidden" name="supplier_id" value={rfq.supplier_id || ""} />
          <div className="grid gap-4 md:grid-cols-2">
            <div><label htmlFor="supplier_name" className="block text-sm font-medium text-neutral-800">Supplier name</label><input id="supplier_name" name="supplier_name" defaultValue={rfq.supplier_name} readOnly={supplierLocked} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 read-only:bg-neutral-50 read-only:text-neutral-600" /></div>
            <div><label htmlFor="supplier_contact_name" className="block text-sm font-medium text-neutral-800">Supplier contact</label><input id="supplier_contact_name" name="supplier_contact_name" defaultValue={rfq.supplier_contact_name || ""} readOnly={supplierLocked} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 read-only:bg-neutral-50 read-only:text-neutral-600" /></div>
            <div><label htmlFor="supplier_contact_method" className="block text-sm font-medium text-neutral-800">Contact method</label><select id="supplier_contact_method" name="supplier_contact_method" defaultValue={rfq.supplier_contact_method || (rfq.supplier_email ? "email" : "whatsapp")} disabled={supplierLocked} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 disabled:bg-neutral-50 disabled:text-neutral-600"><option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="alibaba">Alibaba</option></select></div>
            <div><label htmlFor="supplier_contact_value" className="block text-sm font-medium text-neutral-800">Email, number or link</label><input id="supplier_contact_value" name="supplier_contact_value" defaultValue={rfq.supplier_contact_value || rfq.supplier_email || ""} readOnly={supplierLocked} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 read-only:bg-neutral-50 read-only:text-neutral-600" /></div>
            {supplierLocked ? (
              <>
                <input type="hidden" name="supplier_contact_method" value={rfq.supplier_contact_method || (rfq.supplier_email ? "email" : "whatsapp")} />
                <input type="hidden" name="supplier_contact_value" value={rfq.supplier_contact_value || rfq.supplier_email || ""} />
              </>
            ) : null}
            <input type="hidden" name="supplier_email" value={rfq.supplier_email || ""} />
            <div><label htmlFor="status" className="block text-sm font-medium text-neutral-800">Status</label><select id="status" name="status" defaultValue={rfq.status} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3"><option value="draft">Draft</option><option value="sent">Sent to supplier</option></select></div>
          </div>
          {rfq.supplier_id ? (
            <p className="text-sm text-neutral-600">
              This message is linked to a saved supplier in the directory. Update the saved contact in{" "}
              <Link href={`/app/suppliers?supplier=${rfq.supplier_id}`} className="underline underline-offset-4">
                Suppliers
              </Link>{" "}
              if you want the master record to change too.
            </p>
          ) : null}
          <div><label htmlFor="rfq_subject" className="block text-sm font-medium text-neutral-800">Internal reference</label><input id="rfq_subject" name="rfq_subject" defaultValue={rfq.rfq_subject || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="rfq_body" className="block text-sm font-medium text-neutral-800">Supplier message draft</label><textarea id="rfq_body" name="rfq_body" defaultValue={rfq.rfq_body || ""} className="mt-1 min-h-48 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <button type="submit" className="inline-flex w-fit rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white">Save supplier message</button>
        </form>
      </section>
    </div>
  );
}
