import { formatDate, humanize } from "../detail-helpers";
import type { RequestRecord } from "../types";

export function OpportunitySourcePanel({ request }: { request: RequestRecord | null }) {
  return (
    <section className="rounded-3xl border border-black/8 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Source data</p>
      <h2 className="mt-2 text-xl font-semibold text-neutral-950">Original customer submission</h2>
      <p className="mt-2 text-sm text-neutral-600">
        Keep the raw inbound request here for reference, but out of the way of the main working flow.
      </p>

      <div className="mt-5 flex flex-wrap gap-4 text-sm text-neutral-600">
        <span>Submitted {formatDate(request?.submitted_at)}</span>
        <span>{request?.source ? humanize(request.source) : "Unknown source"}</span>
        <span>{request?.status ? humanize(request.status) : "Unknown status"}</span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {Object.entries(request?.raw_payload_json ?? {}).map(([key, value]) => (
          <div key={key} className="rounded-2xl bg-[#faf7f2] p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">{humanize(key)}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-800">
              {typeof value === "object" ? JSON.stringify(value, null, 2) : String(value || "-")}
            </p>
          </div>
        ))}
        {request?.raw_payload_json ? null : (
          <p className="text-sm text-neutral-600">No raw request payload is available for this opportunity.</p>
        )}
      </div>
    </section>
  );
}
