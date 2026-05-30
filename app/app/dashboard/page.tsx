import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

function stageLabel(stage: string) {
  return stage.replaceAll("_", " ");
}

const statCardClass =
  "rounded-2xl border border-black/8 bg-white px-5 py-4";

function londonDateKey(offsetDays = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
  }).format(date);
}

function formatShortDateLabel(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/London",
  }).format(date);
}

export default async function DashboardPage() {
  const { workspace } = await requireWorkspaceContext();
  const supabase = await createSupabaseServerComponentClient();
  const visitorsStartDate = londonDateKey(-29);

  const [
    { count: openOpportunitiesCount },
    { count: wonCount },
    { count: lostCount },
    { count: contactsCount },
    { count: aimeeChatsCount },
    { data: opportunities },
    { data: activities },
    visitorsResult,
  ] = await Promise.all([
    supabase
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspace.id)
      .not("stage", "in", '("won","lost")'),
    supabase
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspace.id)
      .eq("stage", "won"),
    supabase
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspace.id)
      .eq("stage", "lost"),
    supabase
      .from("contacts")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspace.id),
    supabase
      .from("aimee_chats")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspace.id),
    supabase
      .from("opportunities")
      .select("id, ref_code, title, stage, updated_at")
      .eq("workspace_id", workspace.id)
      .order("updated_at", { ascending: false })
      .limit(8),
    supabase
      .from("activity_logs")
      .select("id, activity_type, activity_text, created_at")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("public_site_visits")
      .select("visitor_key, visited_on, source_label, referrer_host")
      .eq("workspace_id", workspace.id)
      .gte("visited_on", visitorsStartDate),
  ]);

  if (visitorsResult.error) {
    console.error("Dashboard visitor query error:", visitorsResult.error);
  }

  const visitorRows = visitorsResult.data ?? [];
  const todayKey = londonDateKey();
  const weekStartKey = londonDateKey(-6);
  const monthStartKey = londonDateKey(-29);

  const visitorsToday = new Set(
    visitorRows.filter((row) => row.visited_on === todayKey).map((row) => row.visitor_key)
  ).size;

  const visitorsThisWeek = new Set(
    visitorRows
      .filter((row) => row.visited_on >= weekStartKey)
      .map((row) => row.visitor_key)
  ).size;

  const visitorsThisMonth = new Set(
    visitorRows
      .filter((row) => row.visited_on >= monthStartKey)
      .map((row) => row.visitor_key)
  ).size;

  const dailyVisitorCounts = Array.from({ length: 30 }, (_, index) => {
    const dateKey = londonDateKey(index - 29);
    return {
      dateKey,
      label: formatShortDateLabel(dateKey),
      count: visitorRows.filter((row) => row.visited_on === dateKey).length,
    };
  });

  const maxVisitorCount = Math.max(...dailyVisitorCounts.map((day) => day.count), 1);

  const sourceVisitorMap = new Map<string, Set<string>>();
  for (const row of visitorRows) {
    const source = row.source_label?.trim() || row.referrer_host?.trim() || "Direct";
    if (!sourceVisitorMap.has(source)) {
      sourceVisitorMap.set(source, new Set());
    }
    sourceVisitorMap.get(source)?.add(row.visitor_key);
  }

  const topSources = Array.from(sourceVisitorMap.entries())
    .map(([source, visitors]) => ({
      source,
      visitors: visitors.size,
    }))
    .sort((left, right) => right.visitors - left.visitors || left.source.localeCompare(right.source))
    .slice(0, 6);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-black/8 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-neutral-950">Dashboard</h1>
          <p className="mt-2 text-neutral-600">
            A quick view of your live commercial pipeline, customers, and recent assistant activity.
          </p>
        </div>
        <Link
          href="/app/opportunities"
          className="inline-flex rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white"
        >
          View opportunities
        </Link>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className={statCardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Open opportunities
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">
            {openOpportunitiesCount ?? 0}
          </p>
        </div>
        <div className={statCardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Customers
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{contactsCount ?? 0}</p>
        </div>
        <div className={statCardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Aimee chats
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{aimeeChatsCount ?? 0}</p>
        </div>
        <div className={statCardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Won
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{wonCount ?? 0}</p>
        </div>
        <div className={statCardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Lost
          </p>
          <p className="mt-2 text-3xl font-semibold text-neutral-950">{lostCount ?? 0}</p>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-black/8 bg-white p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-950">Public visitors</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Track how many people are landing on the Supplement Lab public site.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-black/8 bg-[#faf7f2] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                Today
              </p>
              <p className="mt-1 text-2xl font-semibold text-neutral-950">{visitorsToday}</p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-[#faf7f2] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                7 days
              </p>
              <p className="mt-1 text-2xl font-semibold text-neutral-950">{visitorsThisWeek}</p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-[#faf7f2] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                30 days
              </p>
              <p className="mt-1 text-2xl font-semibold text-neutral-950">{visitorsThisMonth}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <div className="flex h-40 items-end gap-2 rounded-2xl border border-black/8 bg-[#fcfbf8] px-3 pb-3 pt-6">
            {dailyVisitorCounts.map((day) => (
              <div key={day.dateKey} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
                <div
                  className="w-full rounded-t-xl bg-neutral-950/80"
                  style={{
                    height: `${Math.max((day.count / maxVisitorCount) * 100, day.count > 0 ? 8 : 2)}%`,
                  }}
                  title={`${day.label}: ${day.count} visitor${day.count === 1 ? "" : "s"}`}
                />
                <span className="text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                  {day.label}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-black/8 bg-[#fcfbf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Top sources
            </p>
            <div className="mt-4 space-y-3">
              {topSources.length ? (
                topSources.map((source) => (
                  <div
                    key={source.source}
                    className="flex items-center justify-between gap-4 rounded-xl border border-black/6 bg-white px-3 py-2"
                  >
                    <span className="text-sm font-medium text-neutral-900">{source.source}</span>
                    <span className="text-sm text-neutral-600">{source.visitors}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-neutral-600">Source data will appear as visitors come through.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-black/8 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent opportunities</h2>
            <Link
              href="/app/opportunities"
              className="text-sm text-neutral-600 underline underline-offset-4"
            >
              Open list
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {(opportunities ?? []).length ? (
              opportunities?.map((opportunity) => (
                <Link
                  key={opportunity.id}
                  href={`/app/opportunities/${opportunity.id}`}
                  className="block rounded-2xl border border-black/6 bg-[#faf7f2] p-4 transition hover:bg-[#f4efe8]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-base font-semibold text-neutral-950">
                        {opportunity.ref_code}
                      </p>
                      <p className="mt-1 text-sm text-neutral-700">{opportunity.title}</p>
                    </div>
                    <span className="rounded-full bg-neutral-950 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white">
                      {stageLabel(opportunity.stage)}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-sm text-neutral-600">No opportunities yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-black/8 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent activity</h2>
            <Link
              href="/app/aimee-chats"
              className="text-sm text-neutral-600 underline underline-offset-4"
            >
              View Aimee chats
            </Link>
          </div>
          <div className="mt-5 space-y-4">
            {(activities ?? []).length ? (
              activities?.map((activity) => (
                <div key={activity.id} className="border-l-2 border-neutral-200 pl-4">
                  <p className="text-sm font-medium text-neutral-900">{activity.activity_text}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-neutral-500">
                    {activity.activity_type.replaceAll("_", " ")}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-neutral-600">
                Activity will appear here as work moves through the pipeline.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
