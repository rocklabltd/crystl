import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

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
  contact_id: string | null;
  ref_code: string;
  title: string;
  stage: string;
  updated_at: string;
};

type RequestRecord = {
  id: string;
  contact_id: string | null;
  submitted_at: string;
  raw_payload_json: Record<string, unknown>;
};

function contactName(contact: ContactRecord) {
  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim();
  return fullName || contact.company_name || contact.email || "Unnamed contact";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { workspace } = await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const supabase = await createSupabaseServerComponentClient();

  const { data: contacts } = await supabase
    .from("contacts")
    .select("id, first_name, last_name, email, phone, company_name, country, notes, created_at")
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false });

  const contactList = (contacts ?? []) as ContactRecord[];
  const contactIds = contactList.map((contact) => contact.id);

  const [{ data: opportunities }, { data: requests }] = await Promise.all([
    contactIds.length
      ? supabase
          .from("opportunities")
          .select("id, contact_id, ref_code, title, stage, updated_at")
          .in("contact_id", contactIds)
      : Promise.resolve({ data: [] as OpportunityRecord[] }),
    contactIds.length
      ? supabase
          .from("requests")
          .select("id, contact_id, submitted_at, raw_payload_json")
          .in("contact_id", contactIds)
      : Promise.resolve({ data: [] as RequestRecord[] }),
  ]);

  const opportunityList = (opportunities ?? []) as OpportunityRecord[];
  const requestList = (requests ?? []) as RequestRecord[];
  const totalContacts = contactList.length;
  const activeCustomers = new Set(
    opportunityList
      .filter((opportunity) => !["won", "lost"].includes(opportunity.stage) && opportunity.contact_id)
      .map((opportunity) => opportunity.contact_id)
  ).size;
  const requestCustomers = new Set(
    requestList.map((request) => request.contact_id).filter(Boolean)
  ).size;

  return (
    <div>
      <div className="border-b border-black/8 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">Contacts</p>
        <div className="mt-2 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-neutral-950">Customer records</h1>
            <p className="mt-2 text-neutral-600">
              Every prospect and customer connected to opportunities, requests, and quote work for{" "}
              {workspace.brand_name || workspace.name}.
            </p>
          </div>
          <Link
            href="/app/contacts/new"
            className="rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white"
          >
            New customer
          </Link>
        </div>
      </div>

      {resolvedSearchParams.saved === "created" ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Customer created.
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-black/8 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Total contacts
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{totalContacts}</p>
          <p className="mt-2 text-sm text-neutral-600">
            People and brands already sitting inside your CRM.
          </p>
        </div>
        <div className="rounded-3xl border border-black/8 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Active customers
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{activeCustomers}</p>
          <p className="mt-2 text-sm text-neutral-600">
            Contacts currently linked to open opportunity work.
          </p>
        </div>
        <div className="rounded-3xl border border-black/8 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Customers with requests
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{requestCustomers}</p>
          <p className="mt-2 text-sm text-neutral-600">
            Contacts who have already submitted a brief or enquiry.
          </p>
        </div>
      </div>

      <section className="mt-6 overflow-hidden rounded-3xl border border-black/8 bg-white">
        <div className="grid grid-cols-[1.1fr_1fr_150px_180px] gap-4 border-b border-black/8 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
          <span>Customer</span>
          <span>Company</span>
          <span>Open opportunities</span>
          <span>Latest request</span>
        </div>
        {contactList.length ? (
          contactList.map((contact) => {
            const linkedOpportunities = opportunityList.filter(
              (opportunity) => opportunity.contact_id === contact.id
            );
            const linkedRequests = requestList
              .filter((request) => request.contact_id === contact.id)
              .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
            const openOpportunityCount = linkedOpportunities.filter(
              (opportunity) => !["won", "lost"].includes(opportunity.stage)
            ).length;
            const latestRequest = linkedRequests[0] ?? null;

            return (
              <Link
                key={contact.id}
                href={`/app/contacts/${contact.id}`}
                className="grid grid-cols-[1.1fr_1fr_150px_180px] gap-4 border-b border-black/6 px-6 py-5 text-sm transition hover:bg-[#faf7f2] last:border-b-0"
              >
                <div>
                  <p className="font-medium text-neutral-950">{contactName(contact)}</p>
                  <p className="mt-1 text-neutral-600">{contact.email || "No email"}</p>
                </div>
                <span className="text-neutral-700">{contact.company_name || "Not set"}</span>
                <span className="text-neutral-700">{openOpportunityCount}</span>
                <span className="text-neutral-700">
                  {latestRequest ? formatDate(latestRequest.submitted_at) : "No requests yet"}
                </span>
              </Link>
            );
          })
        ) : (
          <div className="px-6 py-12 text-center text-sm text-neutral-600">No contacts yet.</div>
        )}
      </section>
    </div>
  );
}
