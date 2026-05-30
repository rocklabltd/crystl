import Link from "next/link";

import type { NextActionState } from "../types";

export function OpportunityNextActionPanel({ nextAction }: { nextAction: NextActionState }) {
  return (
    <section className="rounded-3xl border border-black/8 bg-[#f7f4ec] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500">What needs doing next</p>
      <h2 className="mt-2 text-2xl font-semibold text-neutral-950">{nextAction.title}</h2>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-700">{nextAction.description}</p>
      {nextAction.blockers.length ? (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">Before the opportunity can progress:</p>
          <ul className="mt-2 space-y-2">
            {nextAction.blockers.map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="mt-5">
        <Link href={nextAction.ctaHref} className="inline-flex rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950">
          {nextAction.ctaLabel}
        </Link>
      </div>
    </section>
  );
}
