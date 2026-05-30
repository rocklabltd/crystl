import Link from "next/link";

import { contactName, formatCurrency, formatDate } from "../detail-helpers";
import type {
  ContactRecord,
  FormAction,
  NextActionState,
  RequestRecord,
  StructuredRequirementRecord,
  WorkspaceSection,
} from "../types";
import { OpportunityDeleteButton } from "./OpportunityDeleteButton";
import { OpportunityWorkflowControls } from "./OpportunityWorkflowControls";

const navItems: Array<{ label: string; hrefTab: string; section: WorkspaceSection }> = [
  { label: "Overview", hrefTab: "overview", section: "focus" },
  { label: "Brief", hrefTab: "requirement", section: "requirement" },
  { label: "Supplier", hrefTab: "supplier", section: "suppliers" },
  { label: "Quote", hrefTab: "customer", section: "quote" },
  { label: "Source", hrefTab: "source", section: "source" },
  { label: "Activity", hrefTab: "activity", section: "activity" },
];

function sourceLabel(value?: string | null) {
  if (!value) {
    return "Direct";
  }

  switch (value) {
    case "website_form":
      return "Form";
    case "ai_chat":
      return "Aimee";
    case "inbound_email":
      return "Email";
    default:
      return value.replaceAll("_", " ");
  }
}

export function OpportunityHeader({
  opportunityId,
  title,
  refCode,
  stage,
  contact,
  request,
  requirement,
  nextAction,
  updatedAt,
  defaultCurrency,
  dealAmount,
  activeSection,
  internalNotes,
  outcomeReason,
  saveDealAmount,
  saveNotes,
  updateWorkflow,
  deleteOpportunity,
}: {
  opportunityId: string;
  title: string;
  refCode: string;
  stage: string;
  contact: ContactRecord | null;
  request: RequestRecord | null;
  requirement: StructuredRequirementRecord | null;
  nextAction: NextActionState;
  updatedAt: string;
  defaultCurrency: string;
  dealAmount: number | null;
  activeSection: WorkspaceSection;
  internalNotes: string | null;
  outcomeReason: string | null;
  saveDealAmount: FormAction;
  saveNotes: FormAction;
  updateWorkflow: FormAction;
  deleteOpportunity?: (() => void) | null;
}) {
  return (
    <div className="-mx-6 -mt-6 rounded-t-[32px] border-b border-black/8 bg-[#fcfaf7] px-6 pt-6 lg:-mx-8 lg:-mt-8 lg:px-8 lg:pt-8">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)] xl:items-start">
        <div className="min-w-0">
          <Link
            href="/app/opportunities"
            className="text-sm text-neutral-500 underline underline-offset-4"
          >
            Back to opportunities
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">
            Customer opportunity
          </p>
          <div className="mt-2">
            <p className="text-3xl font-semibold text-neutral-950">{refCode}</p>
            <p className="mt-2 text-lg font-medium text-neutral-700">{title}</p>
          </div>
          <div className="mt-4 space-y-2 text-sm text-neutral-700">
            <p className="font-medium text-neutral-950">
              {contactName(contact)}
              {contact?.company_name ? ` · ${contact.company_name}` : ""}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-neutral-600">
              <span>{contact?.email || "No email on file"}</span>
              <span>{contact?.phone || "No phone on file"}</span>
              <span>{contact?.country || "Country not set"}</span>
            </div>
            {contact ? (
              <div>
                <Link
                  href={`/app/contacts/${contact.id}`}
                  className="inline-flex rounded-lg border border-black/10 bg-white px-3 py-2 text-xs font-medium text-neutral-900 transition hover:bg-neutral-50"
                >
                  Open customer record
                </Link>
              </div>
            ) : null}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-black/8 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Target benefit
              </p>
              <p className="mt-2 text-sm font-medium text-neutral-950">
                {requirement?.target_benefit || "Not set"}
              </p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Source
              </p>
              <p className="mt-2 text-sm font-medium text-neutral-950">
                {sourceLabel(request?.source)}
              </p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Pack size
              </p>
              <p className="mt-2 text-sm font-medium text-neutral-950">
                {requirement?.pack_size || "Not set"}
              </p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Quantity
              </p>
              <p className="mt-2 text-sm font-medium text-neutral-950">
                {requirement?.quantity_units ? `${requirement.quantity_units} units` : "Not set"}
              </p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Packaging
              </p>
              <p className="mt-2 text-sm font-medium text-neutral-950">
                {requirement?.packaging_type || "Not set"}
              </p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Timeline
              </p>
              <p className="mt-2 text-sm font-medium text-neutral-950">
                {requirement?.timeline || "Not set"}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-black/6 bg-white p-4">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="space-y-4">
                <div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-neutral-600">
                    <span>Updated {formatDate(updatedAt)}</span>
                  </div>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                    Next action
                  </p>
                  <p className="mt-2 text-sm font-medium text-neutral-950">{nextAction.title}</p>
                  <p className="mt-1 text-sm text-neutral-600">
                    {requirement?.product_type || requirement?.format || title}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-3 xl:items-end">
                <div className="overflow-x-auto">
                  <OpportunityWorkflowControls
                    stage={stage}
                    outcomeReason={outcomeReason}
                    updateWorkflow={updateWorkflow}
                  />
                </div>
                {deleteOpportunity ? (
                  <OpportunityDeleteButton deleteOpportunity={deleteOpportunity} />
                ) : null}
              </div>
            </div>

            <form
              action={saveDealAmount}
              className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                    Deal amount
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-emerald-950">
                    {dealAmount != null ? formatCurrency(defaultCurrency, dealAmount) : "Not set"}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-[420px]">
                  <input
                    id="deal_amount"
                    name="deal_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={dealAmount ?? ""}
                    placeholder="0.00"
                    className="h-11 w-full rounded-xl border border-emerald-200 bg-white px-4 text-sm text-neutral-900"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    Save amount
                  </button>
                </div>
              </div>
            </form>

            <form action={saveNotes} className="mt-5 border-t border-black/8 pt-5">
              <label
                htmlFor="internal_notes"
                className="block text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500"
              >
                Notes
              </label>
              <textarea
                id="internal_notes"
                name="internal_notes"
                defaultValue={internalNotes || ""}
                placeholder="Add internal notes, follow-up reminders, customer context, or anything else you want to keep against this opportunity."
                className="mt-2 min-h-28 w-full rounded-2xl border border-neutral-200 px-4 py-3 text-sm text-neutral-800"
              />
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white transition hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                >
                  Save notes
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="mt-5 flex min-h-[72px] flex-wrap items-center justify-center gap-2 border-t border-black/8 py-4">
        {navItems.map((item) => {
          const isActive = item.section === activeSection;
          return (
            <Link
              key={item.section}
              href={`/app/opportunities/${opportunityId}?tab=${item.hrefTab}`}
              className={[
                "rounded-full px-4 py-2 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950",
                isActive
                  ? "bg-neutral-950 text-white shadow-sm"
                  : "border border-black/10 bg-white text-neutral-700 hover:border-black/20 hover:bg-neutral-50 hover:text-neutral-950",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
