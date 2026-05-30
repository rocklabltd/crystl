"use client";

type OpportunityDeleteButtonProps = {
  deleteOpportunity: () => void;
};

export function OpportunityDeleteButton({ deleteOpportunity }: OpportunityDeleteButtonProps) {
  return (
    <form
      action={deleteOpportunity}
      onSubmit={(event) => {
        if (!window.confirm("Delete this opportunity? This will remove its quotes, supplier replies, activity, and files.")) {
          event.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 hover:text-red-800"
      >
        Delete opportunity
      </button>
    </form>
  );
}
