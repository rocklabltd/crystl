import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import Link from "next/link";

import { PublicSubpageHeader } from "@/app/PublicSubpageHeader";
import { PublicVisitTracker } from "@/app/PublicVisitTracker";

type PageParams = {
  workspaceSlug: string;
  formSlug: string;
};

function createSupabaseServerClient(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {},
      },
    }
  );
}

export default async function PublicFormSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { workspaceSlug, formSlug } = await params;
  const resolvedSearchParams = await searchParams;
  const cookieStore = await cookies();
  const supabase = createSupabaseServerClient(cookieStore);

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, brand_name, primary_colour, public_email")
    .eq("slug", workspaceSlug)
    .single();

  const { data: form } = await supabase
    .from("form_templates")
    .select("headline, intro_text, success_message")
    .eq("workspace_id", workspace?.id ?? "")
    .eq("slug", formSlug)
    .eq("status", "active")
    .single();

  if (!workspace || !form) {
    return (
      <main className="p-8">
        <h1 className="text-xl font-semibold">Form not available</h1>
        <p className="mt-2 text-sm text-gray-500">
          This hosted form is no longer active.
        </p>
      </main>
    );
  }

  const refCode =
    typeof resolvedSearchParams.ref === "string" ? resolvedSearchParams.ref : null;
  const product =
    typeof resolvedSearchParams.product === "string" ? resolvedSearchParams.product : null;
  const format =
    typeof resolvedSearchParams.format === "string" ? resolvedSearchParams.format : null;
  const packSize =
    typeof resolvedSearchParams.packSize === "string" ? resolvedSearchParams.packSize : null;
  const packaging =
    typeof resolvedSearchParams.packaging === "string" ? resolvedSearchParams.packaging : null;

  const summaryRows = [
    ["Reference", refCode],
    ["Product", product],
    ["Format", format],
    ["Pack size", packSize],
    ["Packaging", packaging],
  ].filter(([, value]) => value) as Array<[string, string]>;

  return (
    <main className="min-h-[100dvh] overflow-x-hidden bg-[#2f3940] text-white">
      <PublicVisitTracker workspaceId={workspace.id} />
      <div className="flex min-h-[100dvh] flex-col px-0 py-2 lg:px-0 lg:py-4">
        <PublicSubpageHeader brandName={workspace.brand_name || workspace.name} />
        <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden h-full flex-col border-r border-white/10 bg-[#2b343a] px-4 py-5 lg:flex">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/supplement-lab-mark.png" alt={workspace.brand_name || workspace.name} className="h-20 w-auto object-contain" />
            </div>

            <a
              href={`mailto:${workspace.public_email || "sales@supplementlab.uk"}`}
              className="mt-5 text-sm font-medium text-white/92 transition hover:text-white/80"
            >
              {workspace.public_email || "sales@supplementlab.uk"}
            </a>

            <div className="mt-6 rounded-[24px] border border-white/14 bg-white/6 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                Product enquiry
              </p>
              <h1 className="mt-3 text-2xl font-semibold text-white">{form.headline}</h1>
              <p className="mt-3 text-sm leading-7 text-white/72">
                {form.intro_text || "Tell us what you are building and we will review the best next step for formulation and manufacturing."}
              </p>
            </div>

            <div className="mt-4 rounded-[24px] border border-white/14 bg-white/6 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                How this works
              </p>
              <p className="mt-3 text-sm leading-7 text-white/72">
                Share the brief in a few simple steps. Once submitted, the team will review it and turn it into an opportunity inside the admin portal.
              </p>
            </div>
          </aside>

          <div className="flex h-full min-h-0 w-full flex-col overflow-hidden lg:px-8">
            <div className="mx-auto flex w-full max-w-5xl flex-1 items-center lg:py-3">
              <div className="w-full rounded-[24px] border border-white/14 bg-white/6 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.16)] sm:rounded-[28px] sm:p-8">
                <div className="lg:hidden">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                    Request received
                  </p>
                  <h1 className="mt-3 text-2xl font-semibold text-white">Thanks, we have your enquiry</h1>
                </div>

                <p className="mt-2 text-sm leading-7 text-white/78 sm:text-base">
                  {form.success_message || "Your request has been received and the team will review it shortly."}
                </p>

                {summaryRows.length ? (
                  <div className="mt-6 rounded-[22px] border border-white/12 bg-white/4 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                      Enquiry summary
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {summaryRows.map(([label, value]) => (
                        <div key={label}>
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
                            {label}
                          </p>
                          <p className="mt-1 text-sm text-white/88">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <p className="mt-4 text-sm text-white/56">
                  You can close this page now, or send another request if you need to.
                </p>

                <p className="mt-3 text-sm text-white/56">
                  We will send a confirmation email shortly. If it does not appear within the next 5 minutes, please check your junk mail.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={`/w/${workspaceSlug}/f/${formSlug}`}
                    className="inline-flex rounded-2xl bg-white px-5 py-3 text-sm font-medium text-[#2f3940] transition hover:bg-white/92"
                  >
                    Submit another request
                  </a>
                  <Link
                    href="/"
                    className="inline-flex rounded-2xl border border-white/14 px-5 py-3 text-sm font-medium text-white/88 transition hover:border-white/24 hover:bg-white/8"
                  >
                    Back home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
