import Link from "next/link";

import { requireWorkspaceContext } from "@/lib/auth";

import { createContactAction } from "../actions";

function getMessage(error?: string) {
  switch (error) {
    case "validation":
      return "Add at least a name, company, or email before saving the customer.";
    case "save":
      return "We could not create that customer just now.";
    case "forbidden":
      return "Your role cannot create customers.";
    default:
      return null;
  }
}

export default async function NewContactPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const errorMessage = getMessage(resolvedSearchParams.error);

  return (
    <div className="max-w-4xl">
      <div className="border-b border-black/8 pb-6">
        <Link href="/app/contacts" className="text-sm text-neutral-500 underline underline-offset-4">
          Back to contacts
        </Link>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">
          Contacts
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950">New customer</h1>
        <p className="mt-2 text-neutral-600">
          Add a customer record manually before you start opportunity work.
        </p>
      </div>

      {errorMessage ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <form action={createContactAction} className="mt-6 rounded-3xl border border-black/8 bg-white p-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="first_name" className="block text-sm font-medium text-neutral-800">
              First name
            </label>
            <input id="first_name" name="first_name" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="last_name" className="block text-sm font-medium text-neutral-800">
              Last name
            </label>
            <input id="last_name" name="last_name" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="company_name" className="block text-sm font-medium text-neutral-800">
              Company / brand
            </label>
            <input id="company_name" name="company_name" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="country" className="block text-sm font-medium text-neutral-800">
              Country
            </label>
            <input id="country" name="country" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-neutral-800">
              Email
            </label>
            <input id="email" name="email" type="email" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-neutral-800">
              Phone
            </label>
            <input id="phone" name="phone" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" />
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="notes" className="block text-sm font-medium text-neutral-800">
            Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            className="mt-1 min-h-32 w-full rounded-xl border border-neutral-200 px-4 py-3"
            placeholder="Any useful background on this customer."
          />
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-medium text-white"
          >
            Save customer
          </button>
        </div>
      </form>
    </div>
  );
}
