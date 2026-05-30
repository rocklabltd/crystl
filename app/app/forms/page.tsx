import Link from "next/link";
import { headers } from "next/headers";

import CopyTextButton from "@/components/CopyTextButton";
import { requireWorkspaceContext } from "@/lib/auth";
import { buildFormSnippet } from "@/lib/forms/embed-snippet";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

type FormRecord = {
  id: string;
  name: string;
  slug: string;
  status: string;
  headline: string | null;
  updated_at: string;
};

type FieldCountRecord = {
  form_template_id: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}

export default async function FormsPage() {
  const { workspace, membership } = await requireWorkspaceContext();
  const supabase = await createSupabaseServerComponentClient();

  const { data: formRows } = await supabase
    .from("form_templates")
    .select("id, name, slug, status, headline, updated_at")
    .eq("workspace_id", workspace.id)
    .order("updated_at", { ascending: false });

  const forms = (formRows ?? []) as FormRecord[];
  const formIds = forms.map((form) => form.id);
  const { data: fields } = formIds.length
    ? await supabase.from("form_fields").select("form_template_id").in("form_template_id", formIds)
    : { data: [] as FieldCountRecord[] };

  const fieldCounts = (fields ?? []).reduce<Record<string, number>>((acc, field) => {
    acc[field.form_template_id] = (acc[field.form_template_id] ?? 0) + 1;
    return acc;
  }, {});

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "";
  const protocol = headerStore.get("x-forwarded-proto") || "https";
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || (host ? `${protocol}://${host}` : "")).replace(/\/$/, "");

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-black/8 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">Forms</p>
          <h1 className="mt-2 text-3xl font-semibold text-neutral-950">Hosted form templates</h1>
          <p className="mt-2 text-neutral-600">Manage public intake forms and the fields your workspace exposes.</p>
        </div>
        <p className="text-sm text-neutral-500">Editing available for {membership.role === "viewer" || membership.role === "sales" ? "managers and owners" : membership.role}</p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {forms.length ? (
          forms.map((form) => {
            const snippets = buildFormSnippet({
              appUrl,
              formName: form.name,
              formSlug: form.slug,
              workspaceName: workspace.brand_name || workspace.name,
              workspaceSlug: workspace.slug,
            });

            return (
              <div key={form.id} className="rounded-3xl border border-black/8 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_rgba(24,24,27,0.06)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">/{workspace.slug}/f/{form.slug}</p>
                    <h2 className="mt-2 text-xl font-semibold text-neutral-950">{form.name}</h2>
                  </div>
                  <span className="rounded-full border border-black/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-neutral-700">{form.status}</span>
                </div>
                <p className="mt-4 text-sm leading-6 text-neutral-600">{form.headline || "No headline configured yet."}</p>
                <div className="mt-5 flex items-center justify-between text-sm text-neutral-500">
                  <span>{fieldCounts[form.id] ?? 0} fields</span>
                  <span>Updated {formatDate(form.updated_at)}</span>
                </div>
                <div className="mt-5 flex flex-wrap gap-3 text-sm">
                  <Link href={`/app/forms/${form.id}`} className="inline-flex rounded-xl bg-neutral-950 px-4 py-3 font-medium text-white">
                    Open form
                  </Link>
                  <a href={`/app/forms/${form.id}/embed-snippet`} className="inline-flex rounded-xl border border-black/10 px-4 py-3 font-medium text-neutral-700">
                    Download iframe snippet
                  </a>
                  <a href={`/app/forms/${form.id}/embed-snippet?mode=button`} className="inline-flex rounded-xl border border-black/10 px-4 py-3 font-medium text-neutral-700">
                    Download button snippet
                  </a>
                  <Link href={`/w/${workspace.slug}/f/${form.slug}`} target="_blank" className="inline-flex rounded-xl border border-black/10 px-4 py-3 font-medium text-neutral-700">
                    Open hosted form
                  </Link>
                </div>
                <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-neutral-900">Embed code</h3>
                      <p className="mt-1 text-xs text-neutral-500">Copy the HTML directly from this template card.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <CopyTextButton text={snippets.iframe} label="Copy iframe code" />
                      <CopyTextButton text={snippets.button} label="Copy button code" />
                    </div>
                  </div>
                  <details className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4">
                    <summary className="cursor-pointer text-sm font-medium text-neutral-900">Show embed HTML</summary>
                    <div className="mt-4 grid gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Iframe</p>
                        <textarea readOnly value={snippets.iframe} className="mt-2 min-h-48 w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 font-mono text-xs text-neutral-800" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Button</p>
                        <textarea readOnly value={snippets.button} className="mt-2 min-h-32 w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 font-mono text-xs text-neutral-800" />
                      </div>
                    </div>
                  </details>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-3xl border border-black/8 bg-white p-8 text-sm text-neutral-600">No form templates have been created yet.</div>
        )}
      </div>
    </div>
  );
}
