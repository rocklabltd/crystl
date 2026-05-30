import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";
import { OpportunityDeleteButton } from "./OpportunityDeleteButton";
import {
  deleteOpportunityFromDashboardAction,
  saveOpportunityNotesFromDashboardAction,
  updateOpportunityStageFromDashboardAction,
} from "./actions";

type SearchParams = {
  stage?: string;
  search?: string;
  view?: string;
  saved?: string;
  error?: string;
};

type OpportunityRecord = {
  id: string;
  internal_notes: string | null;
  ref_code: string;
  title: string;
  stage: string;
  updated_at: string;
  contact_id: string | null;
  request_id: string | null;
};

type ContactRecord = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  email: string | null;
};

type RequestRecord = {
  id: string;
  source: string;
};

function stageStyles(stage: string) {
  switch (stage) {
    case "new":
      return {
        badge: "border-slate-200 bg-slate-50 text-slate-800",
        accent: "bg-slate-500",
      };
    case "reviewing":
      return {
        badge: "border-violet-200 bg-violet-50 text-violet-800",
        accent: "bg-violet-500",
      };
    case "awaiting_info":
      return {
        badge: "border-amber-200 bg-amber-50 text-amber-800",
        accent: "bg-amber-500",
      };
    case "sent_for_pricing":
      return {
        badge: "border-sky-200 bg-sky-50 text-sky-800",
        accent: "bg-sky-500",
      };
    case "supplier_response_received":
      return {
        badge: "border-cyan-200 bg-cyan-50 text-cyan-800",
        accent: "bg-cyan-500",
      };
    case "quote_ready":
      return {
        badge: "border-indigo-200 bg-indigo-50 text-indigo-800",
        accent: "bg-indigo-500",
      };
    case "quote_sent":
      return {
        badge: "border-blue-200 bg-blue-50 text-blue-800",
        accent: "bg-blue-500",
      };
    case "won":
      return {
        badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
        accent: "bg-emerald-500",
      };
    case "lost":
      return {
        badge: "border-rose-200 bg-rose-50 text-rose-800",
        accent: "bg-rose-500",
      };
    default:
      return {
        badge: "border-black/10 bg-white text-neutral-700",
        accent: "bg-neutral-400",
      };
  }
}

function stageLabel(value: string) {
  return value.replaceAll("_", " ");
}

function contactName(contact?: ContactRecord) {
  if (!contact) {
    return "No contact linked";
  }

  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim();
  return fullName || contact.company_name || "Unnamed contact";
}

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
      return stageLabel(value);
  }
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const dashboardStageOptions = [
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "awaiting_info", label: "Awaiting info" },
  { value: "sent_for_pricing", label: "Awaiting pricing" },
  { value: "supplier_response_received", label: "Supplier response received" },
  { value: "quote_ready", label: "Quote ready" },
  { value: "quote_sent", label: "Quote sent" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
] as const;

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { workspace } = await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const supabase = await createSupabaseServerComponentClient();

  const { data: opportunities } = await supabase
    .from("opportunities")
    .select("id, ref_code, title, stage, updated_at, contact_id, request_id, internal_notes")
    .eq("workspace_id", workspace.id)
    .order("updated_at", { ascending: false });

  const opportunityRecords = (opportunities ?? []) as OpportunityRecord[];
  const contactIds = Array.from(
    new Set(opportunityRecords.map((item) => item.contact_id).filter(Boolean))
  ) as string[];
  const requestIds = Array.from(
    new Set(opportunityRecords.map((item) => item.request_id).filter(Boolean))
  ) as string[];

  const { data: contacts } = contactIds.length
    ? await supabase
        .from("contacts")
        .select("id, first_name, last_name, company_name, email")
        .in("id", contactIds)
    : { data: [] as ContactRecord[] };
  const { data: requests } = requestIds.length
    ? await supabase.from("requests").select("id, source").in("id", requestIds)
    : { data: [] as RequestRecord[] };

  const contactMap = new Map((contacts ?? []).map((contact) => [contact.id, contact]));
  const requestMap = new Map((requests ?? []).map((request) => [request.id, request]));
  const normalizedSearch = (resolvedSearchParams.search ?? "").trim().toLowerCase();
  const activeView = resolvedSearchParams.view ?? "open";
  const params = new URLSearchParams();
  if (resolvedSearchParams.search) params.set("search", resolvedSearchParams.search);
  if (resolvedSearchParams.stage) params.set("stage", resolvedSearchParams.stage);
  if (resolvedSearchParams.view && resolvedSearchParams.view !== "open") {
    params.set("view", resolvedSearchParams.view);
  }
  const returnTo = `/app/opportunities${params.toString() ? `?${params.toString()}` : ""}`;

  const filteredOpportunities = opportunityRecords.filter((opportunity) => {
    if (activeView === "open" && ["won", "lost"].includes(opportunity.stage)) {
      return false;
    }

    if (activeView === "closed" && !["won", "lost"].includes(opportunity.stage)) {
      return false;
    }

    if (activeView === "won" && opportunity.stage !== "won") {
      return false;
    }

    if (activeView === "lost" && opportunity.stage !== "lost") {
      return false;
    }

    if (resolvedSearchParams.stage && opportunity.stage !== resolvedSearchParams.stage) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const contact = opportunity.contact_id ? contactMap.get(opportunity.contact_id) : undefined;
    const haystack = [
      opportunity.ref_code,
      opportunity.title,
      contactName(contact),
      contact?.company_name ?? "",
      contact?.email ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedSearch);
  });

  const stages = Array.from(new Set(opportunityRecords.map((opportunity) => opportunity.stage)));
  const openCount = opportunityRecords.filter(
    (opportunity) => !["won", "lost"].includes(opportunity.stage)
  ).length;
  const wonCount = opportunityRecords.filter((opportunity) => opportunity.stage === "won").length;
  const lostCount = opportunityRecords.filter((opportunity) => opportunity.stage === "lost").length;

  return (
    <div>
      <form className="rounded-3xl border border-black/8 bg-white p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <h1 className="text-3xl font-semibold text-neutral-950">Opportunities</h1>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: "Open", value: openCount, tone: "text-neutral-950" },
                  { label: "Won", value: wonCount, tone: "text-emerald-700" },
                  { label: "Lost", value: lostCount, tone: "text-rose-700" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="inline-flex items-center gap-2 rounded-full border border-black/8 bg-[#faf7f2] px-3 py-1.5"
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
                      {item.label}
                    </span>
                    <span className={["text-sm font-semibold", item.tone].join(" ")}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 border-t border-black/8 pt-4 xl:flex-row xl:items-end xl:gap-4">
              <div className="min-w-0 flex-1">
                <label htmlFor="search" className="block text-sm font-medium text-neutral-800">
                  Search
                </label>
                <input
                  id="search"
                  name="search"
                  defaultValue={resolvedSearchParams.search ?? ""}
                  placeholder="Customer, company, title, ref code"
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-2.5"
                />
              </div>
              <div className="w-full xl:w-[220px]">
                <label htmlFor="stage" className="block text-sm font-medium text-neutral-800">
                  Stage
                </label>
                <select
                  id="stage"
                  name="stage"
                  defaultValue={resolvedSearchParams.stage ?? ""}
                  className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-2.5"
                >
                  <option value="">All stages</option>
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stageLabel(stage)}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="h-fit shrink-0 rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white"
              >
                Apply filters
              </button>

              <div className="flex flex-wrap gap-2 xl:ml-auto xl:justify-end">
                {[
                  { label: "Open", value: "open" },
                  { label: "Closed", value: "closed" },
                  { label: "Won", value: "won" },
                  { label: "Lost", value: "lost" },
                  { label: "All", value: "all" },
                ].map((view) => {
                  const params = new URLSearchParams();
                  if (resolvedSearchParams.search) {
                    params.set("search", resolvedSearchParams.search);
                  }
                  if (resolvedSearchParams.stage) {
                    params.set("stage", resolvedSearchParams.stage);
                  }
                  if (view.value !== "open") {
                    params.set("view", view.value);
                  }

                  const href = `/app/opportunities${params.toString() ? `?${params.toString()}` : ""}`;
                  const isActive =
                    activeView === view.value || (activeView === "" && view.value === "open");

                  return (
                    <Link
                      key={view.value}
                      href={href}
                      className={[
                        "rounded-full px-3.5 py-1.5 text-sm transition",
                        isActive
                          ? "bg-neutral-950 text-white"
                          : "border border-black/10 bg-white text-neutral-700 hover:border-black/20 hover:bg-neutral-50 hover:text-neutral-950",
                      ].join(" ")}
                    >
                      {view.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <Link
            href="/app/opportunities/new"
            className="shrink-0 rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white"
          >
            New opportunity
          </Link>
        </div>
      </form>

      {resolvedSearchParams.saved === "stage" ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Opportunity stage updated.
        </div>
      ) : null}

      {resolvedSearchParams.saved === "notes" ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Opportunity notes updated.
        </div>
      ) : null}

      {resolvedSearchParams.error === "validation" ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Please check the stage update and try again.
        </div>
      ) : null}

      {resolvedSearchParams.error === "save" ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          We could not update that opportunity just now.
        </div>
      ) : null}

      {resolvedSearchParams.error === "save_notes" ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          We could not save those notes just now.
        </div>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-3xl border border-black/8 bg-white">
        <div className="grid grid-cols-[1.15fr_1.2fr_1.15fr_110px_150px_320px] gap-4 border-b border-black/8 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
          <span>Customer</span>
          <span>Opportunity</span>
          <span>Notes</span>
          <span>Source</span>
          <span>Updated</span>
          <span>Status</span>
        </div>

        {filteredOpportunities.length ? (
          filteredOpportunities.map((opportunity) => {
            const contact = opportunity.contact_id ? contactMap.get(opportunity.contact_id) : undefined;
            const request = opportunity.request_id ? requestMap.get(opportunity.request_id) : undefined;
            const tone = stageStyles(opportunity.stage);
            const deleteOpportunity = deleteOpportunityFromDashboardAction.bind(null, opportunity.id);

            return (
              <div
                key={opportunity.id}
                className="grid grid-cols-[1.15fr_1.2fr_1.15fr_110px_150px_320px] gap-4 border-b border-black/6 px-6 py-5 text-sm transition hover:bg-[#faf7f2] last:border-b-0"
              >
                <span className="relative pl-4 text-neutral-600">
                  <span className={["absolute left-0 top-1 h-12 w-1 rounded-full", tone.accent].join(" ")} />
                  <Link
                    href={`/app/opportunities/${opportunity.id}`}
                    className="block font-medium text-neutral-950 hover:underline"
                  >
                    {contactName(contact)}
                  </Link>
                  <span className="mt-1 block text-sm text-neutral-700">
                    {contact?.company_name || "No company yet"}
                  </span>
                  <span className="mt-1 block text-xs text-neutral-500">
                    {contact?.email || "No email on file"}
                  </span>
                </span>
                <span className="text-neutral-800">
                  <Link
                    href={`/app/opportunities/${opportunity.id}`}
                    className="block text-lg font-semibold text-neutral-950 hover:underline"
                  >
                    {opportunity.ref_code}
                  </Link>
                  <span className="mt-1 block text-sm text-neutral-700">{opportunity.title}</span>
                </span>
                <form action={saveOpportunityNotesFromDashboardAction} className="space-y-2">
                  <input type="hidden" name="opportunity_id" value={opportunity.id} />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <textarea
                    name="internal_notes"
                    defaultValue={opportunity.internal_notes || ""}
                    placeholder="Add notes here..."
                    className="min-h-24 w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-700"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition hover:border-black/20 hover:bg-neutral-50 hover:text-neutral-950"
                    >
                      Save notes
                    </button>
                  </div>
                </form>
                <span className="text-neutral-700">{sourceLabel(request?.source)}</span>
                <span className="text-neutral-700">{formatUpdatedAt(opportunity.updated_at)}</span>
                <div className="space-y-3">
                  <form action={updateOpportunityStageFromDashboardAction} className="flex items-center gap-2">
                    <input type="hidden" name="opportunity_id" value={opportunity.id} />
                    <input type="hidden" name="return_to" value={returnTo} />
                    <select
                      name="stage"
                      defaultValue={opportunity.stage}
                      className={[
                        "min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm font-medium capitalize",
                        tone.badge,
                      ].join(" ")}
                    >
                      {dashboardStageOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-neutral-950 px-3 py-2 text-xs font-medium text-white"
                    >
                      Save
                    </button>
                  </form>
                  <OpportunityDeleteButton
                    deleteOpportunity={deleteOpportunity}
                    label="Delete"
                  />
                </div>
              </div>
            );
          })
        ) : (
          <div className="px-6 py-12 text-center text-sm text-neutral-600">
            No opportunities match those filters yet.
          </div>
        )}
      </div>
    </div>
  );
}
