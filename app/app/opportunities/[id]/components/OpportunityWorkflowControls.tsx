'use client'

import { useState } from "react";

import { stageTone } from "../detail-helpers";
import type { FormAction } from "../types";

const stageOptions = [
  { value: "new", label: "New", guidance: "Fresh enquiry that still needs first review." },
  { value: "reviewing", label: "Reviewing", guidance: "You are shaping the brief and deciding the next commercial step." },
  { value: "awaiting_info", label: "Awaiting info", guidance: "You have contacted the customer and are waiting on more detail." },
  { value: "sent_for_pricing", label: "Sent for pricing", guidance: "The supplier handoff is out and pricing is being chased." },
  { value: "supplier_response_received", label: "Supplier response received", guidance: "Supplier pricing is in and ready to turn into a quote basis." },
  { value: "quote_ready", label: "Quote ready", guidance: "Commercial basis is set and the customer draft can be prepared." },
  { value: "quote_sent", label: "Quote sent", guidance: "Customer quote has gone out and now needs follow-up." },
  { value: "won", label: "Won", guidance: "The opportunity is closed as won." },
  { value: "lost", label: "Lost", guidance: "The opportunity is closed as lost." },
] as const;

export function OpportunityWorkflowControls({
  stage,
  outcomeReason,
  updateWorkflow,
}: {
  stage: string;
  outcomeReason: string | null;
  updateWorkflow: FormAction;
}) {
  const [selectedStage, setSelectedStage] = useState(stage);
  const isClosingStage = selectedStage === "won" || selectedStage === "lost";

  return (
    <form action={updateWorkflow} className="flex min-w-fit items-end gap-3">
      <div className="min-w-[230px]">
        <label
          htmlFor="workflow_stage"
          className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500"
        >
          Current stage
        </label>
        <select
          id="workflow_stage"
          name="stage"
          value={selectedStage}
          onChange={(event) => setSelectedStage(event.target.value)}
          className={[
            "mt-1 h-11 w-full rounded-xl border px-4 text-sm font-medium capitalize",
            stageTone(selectedStage),
          ].join(" ")}
        >
          {stageOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {isClosingStage ? (
        <div className="min-w-[280px]">
          <label
            htmlFor="workflow_outcome_reason"
            className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500"
          >
            Outcome reason
          </label>
          <input
            id="workflow_outcome_reason"
            name="outcome_reason"
            defaultValue={outcomeReason || ""}
            placeholder="Why was this won or lost?"
            className="mt-1 h-11 w-full rounded-xl border border-neutral-200 px-4 text-sm"
          />
        </div>
      ) : null}

      <button
        type="submit"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white transition hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
      >
        Save stage
      </button>
    </form>
  );
}
