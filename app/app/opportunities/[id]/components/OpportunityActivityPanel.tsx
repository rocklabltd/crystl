import { formatDate, humanize } from "../detail-helpers";
import type { ActivityRecord } from "../types";

export function OpportunityActivityPanel({ activity }: { activity: ActivityRecord[] }) {
  return (
    <section className="rounded-3xl border border-black/8 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Activity</p>
      <h2 className="mt-2 text-xl font-semibold text-neutral-950">Full history</h2>
      <div className="mt-5 space-y-4">
        {activity.length ? activity.map((entry) => (
          <div key={entry.id} className="border-l-2 border-neutral-200 pl-4">
            <p className="text-sm font-medium text-neutral-900">{entry.activity_text}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-neutral-500">{humanize(entry.activity_type)} - {formatDate(entry.created_at)}</p>
          </div>
        )) : <p className="text-sm text-neutral-600">No activity logged for this opportunity yet.</p>}
      </div>
    </section>
  );
}

