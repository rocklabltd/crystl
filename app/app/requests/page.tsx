import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import { CheckInboxButton } from "./CheckInboxButton";
import { checkInboundMailboxAction } from "./actions";

type RequestRecord = {
  id: string;
  contact_id: string | null;
  submitted_at: string;
  status: string;
  source: string;
  raw_payload_json: Record<string, unknown>;
};

type ContactRecord = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  email: string | null;
};

type OpportunityRecord = {
  id: string;
  request_id: string | null;
  ref_code: string;
  title: string;
  stage: string;
};

function contactName(contact?: ContactRecord) {
  if (!contact) {
    return "No contact linked";
  }

  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim();
  return fullName || contact.company_name || contact.email || "Unnamed contact";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function humanize(value: string) {
  return value.replaceAll("_", " ");
}

function flashMessage(searchParams: {
  created?: string;
  error?: string;
  saved?: string;
  scanned?: string;
}) {
  if (searchParams.saved === "poll") {
    return {
      tone: "success",
      text: `Inbox checked. ${searchParams.created || "0"} new ${Number(searchParams.created || "0") === 1 ? "enquiry" : "enquiries"} imported from ${searchParams.scanned || "0"} scanned email${Number(searchParams.scanned || "0") === 1 ? "" : "s"}.`,
    };
  }

  if (searchParams.saved === "poll_none") {
    return {
      tone: "success",
      text: `Inbox checked. No new enquiries were found across ${searchParams.scanned || "0"} scanned email${Number(searchParams.scanned || "0") === 1 ? "" : "s"}.`,
    };
  }

  switch (searchParams.error) {
    case "forbidden":
      return { tone: "error", text: "Your role cannot poll the inbox." };
    case "mailbox_config":
      return { tone: "error", text: "The Microsoft 365 mailbox connection is not configured yet." };
    case "mailbox_poll":
      return { tone: "error", text: "We could not check the inbox right now." };
    default:
      return null;
  }
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string; saved?: string; scanned?: string }>;
}) {
  const { workspace, membership } = await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const message = flashMessage(resolvedSearchParams);
  const supabase = await createSupabaseServerComponentClient();

  const { data: requestRows } = await supabase
    .from("requests")
    .select("id, contact_id, submitted_at, status, source, raw_payload_json")
    .eq("workspace_id", workspace.id)
    .order("submitted_at", { ascending: false });

  const requests = (requestRows ?? []) as RequestRecord[];
  const contactIds = Array.from(new Set(requests.map((request) => request.contact_id).filter(Boolean))) as string[];
  const requestIds = requests.map((request) => request.id);

  const [{ data: contactRows }, { data: opportunityRows }] = await Promise.all([
    contactIds.length
      ? supabase.from("contacts").select("id, first_name, last_name, company_name, email").in("id", contactIds)
      : Promise.resolve({ data: [] as ContactRecord[] }),
    requestIds.length
      ? supabase.from("opportunities").select("id, request_id, ref_code, title, stage").in("request_id", requestIds)
      : Promise.resolve({ data: [] as OpportunityRecord[] }),
  ]);

  const contactMap = new Map(((contactRows ?? []) as ContactRecord[]).map((contact) => [contact.id, contact]));
  const opportunityMap = new Map(((opportunityRows ?? []) as OpportunityRecord[]).map((opportunity) => [opportunity.request_id ?? "", opportunity]));

  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-black/8 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">Requests</p>
          <h1 className="mt-2 text-3xl font-semibold text-neutral-950">Inbound request queue</h1>
          <p className="mt-2 text-neutral-600">
            Review the original Supplement Lab submissions before or alongside opportunity work.
          </p>
        </div>

        <form action={checkInboundMailboxAction}>
          <CheckInboxButton disabled={membership.role === "viewer"} />
        </form>
      </div>

      {message ? (
        <p className={["mt-6 rounded-2xl px-4 py-3 text-sm", message.tone === "success" ? "border border-green-200 bg-green-50 text-green-800" : "border border-red-200 bg-red-50 text-red-700"].join(" ")}>
          {message.text}
        </p>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-3xl border border-black/8 bg-white">
        <div className="grid grid-cols-[190px_1.1fr_1fr_180px_220px] gap-4 border-b border-black/8 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
          <span>Submitted</span>
          <span>Contact</span>
          <span>Brief</span>
          <span>Source</span>
          <span>Opportunity</span>
        </div>

        {requests.length ? (
          requests.map((request) => {
            const contact = request.contact_id ? contactMap.get(request.contact_id) : undefined;
            const opportunity = opportunityMap.get(request.id);

            return (
              <div
                key={request.id}
                className="grid grid-cols-[190px_1.1fr_1fr_180px_220px] gap-4 border-b border-black/6 px-6 py-4 text-sm last:border-b-0"
              >
                <div className="text-neutral-700">
                  <p>{formatDate(request.submitted_at)}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.16em] text-neutral-500">{request.status}</p>
                </div>

                <div className="text-neutral-700">
                  <p className="font-medium text-neutral-950">{contactName(contact)}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.16em] text-neutral-500">
                    {contact?.company_name || "No company"}
                  </p>
                </div>

                <div className="text-neutral-700">
                  <p className="font-medium text-neutral-950">
                    {request.raw_payload_json.product_type?.toString() || "No product type"}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-neutral-600">
                    {request.raw_payload_json.extra_notes?.toString() ||
                      request.raw_payload_json.product_goal?.toString() ||
                      "No extra notes"}
                  </p>
                </div>

                <div className="text-neutral-700">
                  <p>{humanize(request.source)}</p>
                </div>

                <div className="text-neutral-700">
                  {opportunity ? (
                    <Link
                      href={`/app/opportunities/${opportunity.id}`}
                      className="inline-flex rounded-xl border border-black/10 px-3 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
                    >
                      {opportunity.ref_code} · {humanize(opportunity.stage)}
                    </Link>
                  ) : (
                    <span className="text-sm text-neutral-500">No opportunity linked</span>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="px-6 py-12 text-center text-sm text-neutral-600">
            No requests have been submitted yet.
          </div>
        )}
      </div>
    </div>
  );
}
