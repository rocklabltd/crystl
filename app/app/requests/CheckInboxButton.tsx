'use client'

import { useFormStatus } from "react-dom";

export function CheckInboxButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-neutral-300"
    >
      {pending ? "Checking inbox..." : "Check inbox now"}
    </button>
  );
}
