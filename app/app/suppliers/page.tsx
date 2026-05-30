import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import { createSupplierAction, updateSupplierAction } from "./actions";

type SupplierRecord = {
  id: string;
  name: string;
  contact_name: string | null;
  contact_method: "email" | "whatsapp" | "alibaba";
  contact_value: string;
  notes: string | null;
  created_at: string;
};

function flashMessage(error?: string, saved?: string) {
  if (saved === "create") return { tone: "success", text: "Supplier created." };
  if (saved === "update") return { tone: "success", text: "Supplier updated." };
  switch (error) {
    case "forbidden":
      return { tone: "error", text: "Your role cannot manage suppliers." };
    case "validation":
      return { tone: "error", text: "Please complete the supplier details and try again." };
    case "save":
      return { tone: "error", text: "We could not save that supplier." };
    default:
      return null;
  }
}

function contactMethodLabel(value: SupplierRecord["contact_method"]) {
  switch (value) {
    case "email":
      return "Email";
    case "whatsapp":
      return "WhatsApp";
    case "alibaba":
      return "Alibaba";
  }
}

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ supplier?: string; saved?: string; error?: string }>;
}) {
  const { workspace } = await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const message = flashMessage(resolvedSearchParams.error, resolvedSearchParams.saved);
  const supabase = await createSupabaseServerComponentClient();

  const { data: supplierRows } = await supabase
    .from("suppliers")
    .select("id, name, contact_name, contact_method, contact_value, notes, created_at")
    .eq("workspace_id", workspace.id)
    .order("name", { ascending: true });

  const suppliers = (supplierRows ?? []) as SupplierRecord[];
  const selectedSupplier =
    suppliers.find((supplier) => supplier.id === resolvedSearchParams.supplier) ??
    suppliers[0] ??
    null;
  const saveSupplier = selectedSupplier ? updateSupplierAction.bind(null, selectedSupplier.id) : createSupplierAction;

  return (
    <div>
      <div className="border-b border-black/8 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">Suppliers</p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950">Supplier directory</h1>
        <p className="mt-2 text-neutral-600">
          Save the people and contact routes you actually use so opportunity messages can be prepared properly.
        </p>
      </div>

      {message ? (
        <p className={["mt-6 rounded-2xl px-4 py-3 text-sm", message.tone === "success" ? "border border-green-200 bg-green-50 text-green-800" : "border border-red-200 bg-red-50 text-red-700"].join(" ")}>
          {message.text}
        </p>
      ) : null}

      <section className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-3xl border border-black/8 bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                {selectedSupplier ? "Edit supplier" : "New supplier"}
              </p>
              <h2 className="mt-2 text-xl font-semibold text-neutral-950">
                {selectedSupplier ? selectedSupplier.name : "Add a supplier"}
              </h2>
            </div>
            {selectedSupplier ? (
              <Link href="/app/suppliers" className="text-sm text-neutral-600 underline underline-offset-4">
                Add another
              </Link>
            ) : null}
          </div>

          <form action={saveSupplier} className="mt-5 grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="supplier_name" className="block text-sm font-medium text-neutral-800">Supplier name</label>
                <input id="supplier_name" name="name" defaultValue={selectedSupplier?.name || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" required />
              </div>
              <div>
                <label htmlFor="contact_name" className="block text-sm font-medium text-neutral-800">Contact name</label>
                <input id="contact_name" name="contact_name" defaultValue={selectedSupplier?.contact_name || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" placeholder="e.g. Tracy" />
              </div>
              <div>
                <label htmlFor="contact_method" className="block text-sm font-medium text-neutral-800">Contact method</label>
                <select id="contact_method" name="contact_method" defaultValue={selectedSupplier?.contact_method || "whatsapp"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3">
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="alibaba">Alibaba</option>
                </select>
              </div>
              <div>
                <label htmlFor="contact_value" className="block text-sm font-medium text-neutral-800">Email, number or link</label>
                <input id="contact_value" name="contact_value" defaultValue={selectedSupplier?.contact_value || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" required />
              </div>
            </div>
            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-neutral-800">Notes</label>
              <textarea id="notes" name="notes" defaultValue={selectedSupplier?.notes || ""} className="mt-1 min-h-32 w-full rounded-xl border border-neutral-200 px-4 py-3" placeholder="Optional notes about this supplier or relationship." />
            </div>
            <button type="submit" className="inline-flex w-fit rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white">
              {selectedSupplier ? "Save supplier" : "Create supplier"}
            </button>
          </form>
        </div>

        <div className="overflow-hidden rounded-3xl border border-black/8 bg-white">
          <div className="grid grid-cols-[1fr_170px_1.1fr] gap-4 border-b border-black/8 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            <span>Supplier</span>
            <span>Method</span>
            <span>Contact detail</span>
          </div>
          {suppliers.length ? (
            suppliers.map((supplier) => (
              <Link
                key={supplier.id}
                href={`/app/suppliers?supplier=${supplier.id}`}
                className={[
                  "grid grid-cols-[1fr_170px_1.1fr] gap-4 border-b border-black/6 px-6 py-4 text-sm transition last:border-b-0",
                  selectedSupplier?.id === supplier.id ? "bg-[#faf7f2]" : "hover:bg-[#faf7f2]",
                ].join(" ")}
              >
                <div>
                  <p className="font-medium text-neutral-950">{supplier.name}</p>
                  <p className="mt-1 text-neutral-600">{supplier.contact_name || "No contact name"}</p>
                </div>
                <span className="text-neutral-700">{contactMethodLabel(supplier.contact_method)}</span>
                <span className="break-all text-neutral-700">{supplier.contact_value}</span>
              </Link>
            ))
          ) : (
            <div className="px-6 py-12 text-center text-sm text-neutral-600">No suppliers saved yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}
