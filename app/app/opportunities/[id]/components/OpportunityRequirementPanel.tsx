import type { FormAction, RequestRecord, StructuredRequirementRecord } from "../types";

export function OpportunityRequirementPanel({
  request,
  requirement,
  saveRequirement,
}: {
  request: RequestRecord | null;
  requirement: StructuredRequirementRecord | null;
  saveRequirement: FormAction;
}) {
  return (
    <section className="rounded-3xl border border-black/8 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Requirement</p>
      <h2 className="mt-2 text-xl font-semibold text-neutral-950">Structure the brief</h2>
      <p className="mt-2 text-sm text-neutral-600">Tidy up the inbound request so supplier outreach and quoting are based on a usable brief.</p>
      <form action={saveRequirement} className="mt-5 grid gap-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div><label htmlFor="product_type" className="block text-sm font-medium text-neutral-800">Product type</label><input id="product_type" name="product_type" defaultValue={requirement?.product_type || request?.raw_payload_json?.product_type?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="format" className="block text-sm font-medium text-neutral-800">Format</label><input id="format" name="format" defaultValue={requirement?.format || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="target_benefit" className="block text-sm font-medium text-neutral-800">Target benefit</label><input id="target_benefit" name="target_benefit" defaultValue={requirement?.target_benefit || request?.raw_payload_json?.product_goal?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="market" className="block text-sm font-medium text-neutral-800">Market</label><input id="market" name="market" defaultValue={requirement?.market || request?.raw_payload_json?.target_market?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="quantity_units" className="block text-sm font-medium text-neutral-800">Quantity units</label><input id="quantity_units" name="quantity_units" type="number" defaultValue={requirement?.quantity_units?.toString() || request?.raw_payload_json?.target_quantity?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="pack_size" className="block text-sm font-medium text-neutral-800">Pack size</label><input id="pack_size" name="pack_size" defaultValue={requirement?.pack_size || request?.raw_payload_json?.pack_size?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="packaging_type" className="block text-sm font-medium text-neutral-800">Packaging type</label><input id="packaging_type" name="packaging_type" defaultValue={requirement?.packaging_type || request?.raw_payload_json?.packaging_preference?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="target_positioning" className="block text-sm font-medium text-neutral-800">Target positioning</label><input id="target_positioning" name="target_positioning" defaultValue={requirement?.target_positioning || request?.raw_payload_json?.budget_positioning?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="timeline" className="block text-sm font-medium text-neutral-800">Timeline</label><input id="timeline" name="timeline" defaultValue={requirement?.timeline || request?.raw_payload_json?.launch_timeline?.toString() || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          <div><label htmlFor="formulation_support_needed" className="block text-sm font-medium text-neutral-800">Formulation support needed</label><select id="formulation_support_needed" name="formulation_support_needed" defaultValue={requirement?.formulation_support_needed ? "true" : "false"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3"><option value="false">No</option><option value="true">Yes</option></select></div>
        </div>
        <div><label htmlFor="cleaned_summary" className="block text-sm font-medium text-neutral-800">Cleaned summary</label><textarea id="cleaned_summary" name="cleaned_summary" defaultValue={requirement?.cleaned_summary || ""} className="mt-1 min-h-32 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
        <div><label htmlFor="requirement_json" className="block text-sm font-medium text-neutral-800">Flexible requirement JSON</label><textarea id="requirement_json" name="requirement_json" defaultValue={JSON.stringify(requirement?.requirement_json || {}, null, 2)} className="mt-1 min-h-48 w-full rounded-xl border border-neutral-200 px-4 py-3 font-mono text-sm" /></div>
        <button type="submit" className="inline-flex w-fit rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white">Save structured requirement</button>
      </form>
    </section>
  );
}
