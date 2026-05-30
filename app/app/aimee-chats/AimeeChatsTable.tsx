"use client";

import { ChevronDown, ChevronUp, Copy } from "lucide-react";
import { useMemo, useState } from "react";

type AimeeChatRecord = {
  created_at: string;
  draft_json: Record<string, string>;
  id: string;
  jumped_to_email_at: string | null;
  last_message_preview: string | null;
  ref_code: string | null;
  session_key: string;
  status: "active" | "jumped_to_email" | "submitted_enquiry";
  submitted_at: string | null;
  transcript_json: Array<{ content: string; role: "assistant" | "user" }>;
  updated_at: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function statusLabel(status: AimeeChatRecord["status"]) {
  if (status === "jumped_to_email") {
    return "Jumped to email";
  }

  if (status === "submitted_enquiry") {
    return "Enquiry submitted";
  }

  return "Active chat";
}

function buildTranscriptText(chat: AimeeChatRecord) {
  return chat.transcript_json
    .map((message) => `${message.role === "assistant" ? "Aimee" : "Visitor"}: ${message.content}`)
    .join("\n\n");
}

export function AimeeChatsTable({ chats }: { chats: AimeeChatRecord[] }) {
  const [filter, setFilter] = useState<"today" | "7days" | "all">("today");
  const [openChatId, setOpenChatId] = useState<string | null>(chats[0]?.id ?? null);
  const [copiedChatId, setCopiedChatId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);

    if (filter === "all") {
      return chats;
    }

    return chats.filter((chat) => {
      const updatedAt = new Date(chat.updated_at);

      if (filter === "today") {
        return updatedAt >= startOfToday;
      }

      return updatedAt >= sevenDaysAgo;
    });
  }, [chats, filter]);

  async function copyTranscript(chat: AimeeChatRecord) {
    await navigator.clipboard.writeText(buildTranscriptText(chat));
    setCopiedChatId(chat.id);
    window.setTimeout(() => setCopiedChatId((current) => (current === chat.id ? null : current)), 2000);
  }

  if (!rows.length) {
    return (
      <div className="mt-6">
        <div className="mb-4 flex items-center gap-3">
          <label htmlFor="aimee-chat-filter" className="text-sm font-medium text-neutral-700">
            Show
          </label>
          <select
            id="aimee-chat-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value as "today" | "7days" | "all")}
            className="rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-neutral-900"
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 days</option>
            <option value="all">All chats</option>
          </select>
        </div>

        <div className="rounded-3xl border border-black/8 bg-white px-6 py-12 text-center text-sm text-neutral-600">
          No Aimee chats found for this filter.
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="mb-4 flex items-center gap-3">
        <label htmlFor="aimee-chat-filter" className="text-sm font-medium text-neutral-700">
          Show
        </label>
        <select
          id="aimee-chat-filter"
          value={filter}
          onChange={(event) => setFilter(event.target.value as "today" | "7days" | "all")}
          className="rounded-xl border border-black/10 bg-white px-3 py-2 text-sm text-neutral-900"
        >
          <option value="today">Today</option>
          <option value="7days">Last 7 days</option>
          <option value="all">All chats</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-3xl border border-black/8 bg-white">
      <div className="grid grid-cols-[180px_160px_minmax(0,1fr)_170px_56px] gap-4 border-b border-black/8 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
        <span>Updated</span>
        <span>Status</span>
        <span>Latest message</span>
        <span>Ref</span>
        <span />
      </div>

      {rows.map((chat) => {
        const isOpen = openChatId === chat.id;

        return (
          <div key={chat.id} className="border-b border-black/6 last:border-b-0">
            <button
              type="button"
              onClick={() => setOpenChatId((current) => (current === chat.id ? null : chat.id))}
              className="grid w-full grid-cols-[180px_160px_minmax(0,1fr)_170px_56px] gap-4 px-6 py-4 text-left transition hover:bg-neutral-50"
            >
              <div className="text-sm text-neutral-700">{formatDate(chat.updated_at)}</div>
              <div>
                <span className="rounded-full border border-black/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-700">
                  {statusLabel(chat.status)}
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-neutral-950">
                  {chat.last_message_preview || "No preview available"}
                </p>
              </div>
              <div className="text-sm font-medium text-neutral-700">
                {chat.ref_code || "Not submitted"}
              </div>
              <div className="flex items-center justify-end text-neutral-500">
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </div>
            </button>

            {isOpen ? (
              <div className="border-t border-black/6 bg-neutral-50/70 px-6 py-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-neutral-600">
                    Started {formatDate(chat.created_at)}
                    {chat.submitted_at ? ` · Submitted ${formatDate(chat.submitted_at)}` : ""}
                    {chat.jumped_to_email_at ? ` · Jumped to email ${formatDate(chat.jumped_to_email_at)}` : ""}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyTranscript(chat)}
                    className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100"
                  >
                    <Copy className="h-4 w-4" />
                    {copiedChatId === chat.id ? "Copied" : "Copy transcript"}
                  </button>
                </div>

                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.9fr)]">
                  <div className="rounded-2xl border border-black/8 bg-white p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                      Transcript
                    </p>
                    <div className="mt-4 max-h-[520px] space-y-4 overflow-y-auto pr-2">
                      {chat.transcript_json.map((message, index) => (
                        <div key={`${chat.id}-${index}`}>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
                            {message.role === "assistant" ? "Aimee" : "Visitor"}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-700">
                            {message.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-black/8 bg-white p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                      Captured details
                    </p>
                    <dl className="mt-4 space-y-3 text-sm">
                      <div>
                        <dt className="text-neutral-500">Name</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.full_name || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Email</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.email || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Brand</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.brand_or_company_name || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Product</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.product_type || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Target benefit</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.product_goal || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Format</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.proposed_format || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Servings per unit</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.servings_per_unit || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Pack size</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.pack_size || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Packaging type</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.packaging_type || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Target market</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.target_market || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Target quantity</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.target_quantity || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Target positioning</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.target_positioning || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Ingredient direction</dt>
                        <dd className="font-medium text-neutral-900">
                          {chat.draft_json.ingredient_recommendations || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Ingredients and dosages</dt>
                        <dd className="whitespace-pre-wrap font-medium text-neutral-900">
                          {chat.draft_json.ingredients_and_dosages || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">Per-serving notes</dt>
                        <dd className="whitespace-pre-wrap font-medium text-neutral-900">
                          {chat.draft_json.ingredient_dosage_notes || "Not captured"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-neutral-500">General description</dt>
                        <dd className="whitespace-pre-wrap font-medium text-neutral-900">
                          {chat.draft_json.general_description || "Not captured"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
      </div>
    </div>
  );
}
