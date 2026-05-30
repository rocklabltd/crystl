"use client";

type OpportunityDeleteButtonProps = {
  deleteOpportunity: () => void;
  label?: string;
};

export function OpportunityDeleteButton({
  deleteOpportunity,
  label = "Delete opportunity",
}: OpportunityDeleteButtonProps) {
  return (
    <form
      action={deleteOpportunity}
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Delete this opportunity? This will remove its quotes, supplier replies, activity, and files."
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 hover:text-red-800"
      >
        {label}
      </button>
    </form>
  );
}
