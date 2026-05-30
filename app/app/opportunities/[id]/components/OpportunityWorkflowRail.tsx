import { humanize } from "../detail-helpers";
import type { WorkflowRailStep } from "../types";

const toneMap: Record<WorkflowRailStep["status"], string> = {
  complete: "border-neutral-950 bg-neutral-950 text-white",
  current: "border-neutral-950 bg-white text-neutral-950",
  upcoming: "border-black/10 bg-white text-neutral-600",
  locked: "border-black/6 bg-neutral-100 text-neutral-400",
};

export function OpportunityWorkflowRail({ steps }: { steps: WorkflowRailStep[] }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-nowrap items-center gap-4 overflow-x-auto pb-1">
        {steps.map((step, index) => (
          <div key={step.key} className="flex min-w-fit items-center gap-3">
            <div
              className={[
                "flex h-8 w-8 flex-none items-center justify-center rounded-full border text-sm font-medium",
                toneMap[step.status],
              ].join(" ")}
            >
              {index + 1}
            </div>
            <div className="min-w-fit">
              <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500">
                {step.status === "current"
                  ? "Current"
                  : step.status === "complete"
                    ? "Done"
                    : step.status === "locked"
                      ? "Locked"
                      : "Next"}
              </p>
              <p className="mt-0.5 text-sm font-medium text-neutral-900">{humanize(step.label)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
