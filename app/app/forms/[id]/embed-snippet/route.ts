import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildFormSnippet } from "@/lib/forms/embed-snippet";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const { workspace } = await requireWorkspaceContext();
  const { id } = await params;
  const supabase = createSupabaseAdminClient();

  const { data: form, error } = await supabase
    .from("form_templates")
    .select("id, name, slug")
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .single();

  if (error || !form) {
    return new Response("Form not found", { status: 404 });
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, "");
  const snippet = buildFormSnippet({
    appUrl,
    formName: form.name,
    formSlug: form.slug,
    workspaceName: workspace.brand_name || workspace.name,
    workspaceSlug: workspace.slug,
  });

  const mode = new URL(request.url).searchParams.get("mode") || "iframe";
  const filename = mode === "button"
    ? `crystl-${form.slug}-button-snippet.html`
    : `crystl-${form.slug}-embed-snippet.html`;

  return new Response(mode === "button" ? snippet.button : snippet.iframe, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
