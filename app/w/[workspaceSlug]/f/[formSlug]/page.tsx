import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { PublicSubpageHeader } from "@/app/PublicSubpageHeader";
import { PublicVisitTracker } from "@/app/PublicVisitTracker";
import { PublicForm } from "./PublicForm";
import { submitPublicForm } from "./actions";
import type { PublicFormField } from "./form-state";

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

export default async function PublicFormPage({
  params,
}: {
  params: Promise<PageParams>;
}) {
  const { workspaceSlug, formSlug } = await params;
  const cookieStore = await cookies();
  const supabase = createSupabaseServerClient(cookieStore);

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id, name, slug, brand_name, primary_colour, logo_url, public_email, assistant_name")
    .eq("slug", workspaceSlug)
    .single();

  if (workspaceError) {
    console.error("Workspace query error:", workspaceError);
  }

  if (!workspace) {
    return (
      <main className="p-8">
        <h1 className="text-xl font-semibold">Workspace not found</h1>
        <p className="mt-2 text-sm text-gray-500">
          Checked slug: {workspaceSlug}
        </p>
      </main>
    );
  }

  const { data: form, error: formError } = await supabase
    .from("form_templates")
    .select("id, headline, intro_text, submit_button_text, status")
    .eq("workspace_id", workspace.id)
    .eq("slug", formSlug)
    .eq("status", "active")
    .single();

  if (formError) {
    console.error("Form query error:", formError);
  }

  if (!form) {
    return (
      <main className="p-8">
        <h1 className="text-xl font-semibold">Form not found</h1>
        <p className="mt-2 text-sm text-gray-500">
          Checked form slug: {formSlug}
        </p>
      </main>
    );
  }

  const { data: fields, error: fieldsError } = await supabase
    .from("form_fields")
    .select("id, field_key, label, field_type, required, placeholder, help_text, options_json, conditional_logic_json, step_key, step_title")
    .eq("form_template_id", form.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (fieldsError) {
    console.error("Fields query error:", fieldsError);
  }

  const formAction = submitPublicForm.bind(
    null,
    workspaceSlug,
    formSlug,
    workspace.id,
    form.id,
    (fields ?? []) as PublicFormField[]
  );

  return (
    <main className="min-h-[100dvh] overflow-x-hidden bg-[#2f3940] text-white">
      <PublicVisitTracker workspaceId={workspace.id} />
      <div className="flex min-h-[100dvh] flex-col px-0 py-2 lg:px-0 lg:py-4">
        <PublicSubpageHeader brandName={workspace.brand_name || workspace.name} />
        <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden h-full flex-col border-r border-white/10 bg-[#2f3940] px-4 py-5 lg:flex">
            <div className="rounded-[24px] border border-white/14 bg-white/6 p-4">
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
            <div className="mx-auto w-full max-w-5xl lg:py-3">
              <div className="mb-4 rounded-[24px] border border-white/14 bg-white/6 p-4 lg:hidden">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
                  {workspace.brand_name || workspace.name}
                </p>
                <h1 className="mt-3 text-2xl font-semibold text-white">{form.headline}</h1>
                <p className="mt-3 text-sm leading-7 text-white/72">
                  {form.intro_text || "Tell us what you are building and we will review the best next step for formulation and manufacturing."}
                </p>
              </div>

              <PublicForm
                action={formAction}
                fields={(fields ?? []) as PublicFormField[]}
                formSlug={formSlug}
                introText={form.intro_text}
                submitButtonText={form.submit_button_text}
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
