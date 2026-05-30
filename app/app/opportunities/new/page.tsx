import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import { createManualOpportunityAction } from "../actions";

function getMessage(error?: string) {
  switch (error) {
    case "validation":
      return "Add an opportunity title before saving.";
    case "save":
      return "We could not create that opportunity just now.";
    case "forbidden":
      return "Your role cannot create opportunities.";
    default:
      return null;
  }
}

export default async function NewOpportunityPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { workspace } = await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const errorMessage = getMessage(resolvedSearchParams.error);
  const supabase = await createSupabaseServerComponentClient();

  const { data: contacts } = await supabase
    .from("contacts")
    .select("id, first_name, last_name, company_name, email")
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false });

  return (
    <div className="max-w-4xl">
      <div className="border-b border-black/8 pb-6">
        <Link href="/app/opportunities" className="text-sm text-neutral-500 underline underline-offset-4">
          Back to opportunities
        </Link>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">
          Opportunities
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950">New opportunity</h1>
        <p className="mt-2 text-neutral-600">
          Create an opportunity manually and link it to an existing customer if you want.
        </p>
      </div>

      {errorMessage ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <form action={createManualOpportunityAction} className="mt-6 rounded-3xl border border-black/8 bg-white p-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-neutral-800">
              Opportunity title
            </label>
            <input
              id="title"
              name="title"
              className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3"
              placeholder="Example: Sleep capsules"
            />
          </div>
          <div>
            <label htmlFor="stage" className="block text-sm font-medium text-neutral-800">
              Starting stage
            </label>
            <select id="stage" name="stage" defaultValue="new" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3">
              <option value="new">New</option>
              <option value="reviewing">Reviewing</option>
              <option value="awaiting_info">Awaiting info</option>
              <option value="sent_for_pricing">Awaiting pricing</option>
              <option value="supplier_response_received">Supplier response received</option>
              <option value="quote_ready">Quote ready</option>
              <option value="quote_sent">Quote sent</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="contact_id" className="block text-sm font-medium text-neutral-800">
              Linked customer
            </label>
            <select id="contact_id" name="contact_id" defaultValue="" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3">
              <option value="">No linked customer yet</option>
              {(contacts ?? []).map((contact) => {
                const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim();
                const label =
                  fullName ||
                  contact.company_name ||
                  contact.email ||
                  "Unnamed customer";

                return (
                  <option key={contact.id} value={contact.id}>
                    {contact.company_name ? `${label} - ${contact.company_name}` : label}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label htmlFor="deal_amount" className="block text-sm font-medium text-neutral-800">
              Deal amount
            </label>
            <input
              id="deal_amount"
              name="deal_amount"
              type="number"
              min="0"
              step="0.01"
              className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3"
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="summary" className="block text-sm font-medium text-neutral-800">
            Summary
          </label>
          <textarea
            id="summary"
            name="summary"
            className="mt-1 min-h-28 w-full rounded-xl border border-neutral-200 px-4 py-3"
            placeholder="Short summary of what this opportunity is about."
          />
        </div>

        <div className="mt-5">
          <label htmlFor="internal_notes" className="block text-sm font-medium text-neutral-800">
            Internal notes
          </label>
          <textarea
            id="internal_notes"
            name="internal_notes"
            className="mt-1 min-h-32 w-full rounded-xl border border-neutral-200 px-4 py-3"
            placeholder="Any commercial context, follow-up notes, or background you want to keep."
          />
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-medium text-white"
          >
            Save opportunity
          </button>
        </div>
      </form>
    </div>
  );
}
