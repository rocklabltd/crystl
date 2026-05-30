import Link from "next/link";
import { notFound } from "next/navigation";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

type PageParams = {
  id: string;
};

type ContactRecord = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  country: string | null;
  notes: string | null;
  created_at: string;
};

type OpportunityRecord = {
  id: string;
  ref_code: string;
  title: string;
  stage: string;
  updated_at: string;
};

type RequestRecord = {
  id: string;
  source: string;
  submitted_at: string;
  raw_payload_json: Record<string, unknown>;
};

function contactName(contact: ContactRecord) {
  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim();
  return fullName || contact.company_name || contact.email || "Unnamed contact";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function stageLabel(value: string) {
  return value.replaceAll("_", " ");
}

function sourceLabel(value: string) {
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

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<PageParams>;
}) {
  const { workspace } = await requireWorkspaceContext();
  const { id } = await params;
  const supabase = await createSupabaseServerComponentClient();

  const { data: contact, error: contactError } = await supabase
    .from("contacts")
    .select("id, first_name, last_name, email, phone, company_name, country, notes, created_at")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .single();

  if (contactError || !contact) {
    notFound();
  }

  const [{ data: opportunities }, { data: requests }] = await Promise.all([
    supabase
      .from("opportunities")
      .select("id, ref_code, title, stage, updated_at")
      .eq("workspace_id", workspace.id)
      .eq("contact_id", contact.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("requests")
      .select("id, source, submitted_at, raw_payload_json")
      .eq("workspace_id", workspace.id)
      .eq("contact_id", contact.id)
      .order("submitted_at", { ascending: false }),
  ]);

  const opportunityList = (opportunities ?? []) as OpportunityRecord[];
  const requestList = (requests ?? []) as RequestRecord[];
  const openOpportunities = opportunityList.filter(
    (opportunity) => !["won", "lost"].includes(opportunity.stage)
  ).length;

  return (
    <div className="space-y-6">
      <div className="border-b border-black/8 pb-6">
        <Link
          href="/app/contacts"
          className="text-sm text-neutral-500 underline underline-offset-4"
        >
          Back to contacts
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">
          Customer record
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950">{contactName(contact)}</h1>
        <p className="mt-2 text-neutral-600">
          {contact.company_name || "No company recorded"} · {contact.email || "No email on file"}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-black/8 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Open opportunities
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{openOpportunities}</p>
          <p className="mt-2 text-sm text-neutral-600">
            Current commercial threads still being worked.
          </p>
        </div>
        <div className="rounded-3xl border border-black/8 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Total opportunities
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">
            {opportunityList.length}
          </p>
          <p className="mt-2 text-sm text-neutral-600">
            Every opportunity already linked to this customer.
          </p>
        </div>
        <div className="rounded-3xl border border-black/8 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Requests
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{requestList.length}</p>
          <p className="mt-2 text-sm text-neutral-600">
            Inbound briefs and enquiries captured for this customer.
          </p>
        </div>
      </div>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-3xl border border-black/8 bg-white p-6">
          <h2 className="text-xl font-semibold text-neutral-950">Customer detail</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Name</p>
              <p className="mt-1 text-sm text-neutral-800">{contactName(contact)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Company</p>
              <p className="mt-1 text-sm text-neutral-800">{contact.company_name || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Email</p>
              <p className="mt-1 text-sm text-neutral-800">{contact.email || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Phone</p>
              <p className="mt-1 text-sm text-neutral-800">{contact.phone || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Country</p>
              <p className="mt-1 text-sm text-neutral-800">{contact.country || "Not set"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Created</p>
              <p className="mt-1 text-sm text-neutral-800">{formatDate(contact.created_at)}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Notes</p>
              <p className="mt-1 text-sm leading-6 text-neutral-800">
                {contact.notes || "No notes yet."}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-black/8 bg-white p-6">
          <h2 className="text-xl font-semibold text-neutral-950">Latest requests</h2>
          <div className="mt-4 space-y-3">
            {requestList.length ? (
              requestList.map((request) => (
                <div key={request.id} className="rounded-2xl border border-black/6 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-medium text-neutral-950">
                      {formatDate(request.submitted_at)}
                    </p>
                    <span className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700">
                      {sourceLabel(request.source)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-neutral-700">
                    {request.raw_payload_json.product_type?.toString() ||
                      request.raw_payload_json.product_goal?.toString() ||
                      "No product detail captured"}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-neutral-600">No requests yet.</p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-black/8 bg-white p-6">
        <h2 className="text-xl font-semibold text-neutral-950">Opportunity history</h2>
        <div className="mt-4 space-y-3">
          {opportunityList.length ? (
            opportunityList.map((opportunity) => (
              <Link
                key={opportunity.id}
                href={`/app/opportunities/${opportunity.id}`}
                className="block rounded-2xl border border-black/6 bg-[#faf7f2] p-4 transition hover:border-black/12"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-neutral-950">{opportunity.ref_code}</p>
                    <p className="mt-1 text-sm text-neutral-700">{opportunity.title}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex rounded-full border border-black/10 bg-white px-2.5 py-1 text-xs font-medium capitalize text-neutral-700">
                      {stageLabel(opportunity.stage)}
                    </span>
                    <p className="mt-2 text-xs text-neutral-500">
                      {formatDate(opportunity.updated_at)}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <p className="text-sm text-neutral-600">No linked opportunities yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
