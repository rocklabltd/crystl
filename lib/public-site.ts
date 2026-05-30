import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const PUBLIC_WORKSPACE_SLUG = "supplement-lab";
const DEFAULT_ASSISTANT_NAME = "Aimee";
const DEFAULT_PUBLIC_EMAIL = "sales@supplementlab.uk";

function createPublicSupabaseServerClient(cookieStore: Awaited<ReturnType<typeof cookies>>) {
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

function withAlpha(hex: string | null | undefined, alphaHex: string, fallback: string) {
  if (!hex) {
    return fallback;
  }

  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return `${trimmed}${alphaHex}`;
  }

  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const expanded = trimmed
      .slice(1)
      .split("")
      .map((value) => value + value)
      .join("");

    return `#${expanded}${alphaHex}`;
  }

  return fallback;
}

export async function getSupplementLabPublicSiteData() {
  const cookieStore = await cookies();
  const supabase = createPublicSupabaseServerClient(cookieStore);

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, slug, brand_name, primary_colour, logo_url, assistant_name, public_phone, public_email, public_postal_address")
    .eq("slug", PUBLIC_WORKSPACE_SLUG)
    .single();

  if (!workspace) {
    return null;
  }

  const { data: form } = await supabase
    .from("form_templates")
    .select("id, slug, headline")
    .eq("workspace_id", workspace.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const brandName = workspace.brand_name || workspace.name;
  const assistantName = workspace.assistant_name?.trim() || DEFAULT_ASSISTANT_NAME;
  const publicEmail = workspace.public_email?.trim() || DEFAULT_PUBLIC_EMAIL;
  const primaryColour = workspace.primary_colour || "#1b1713";

  return {
    workspaceId: workspace.id,
    workspaceSlug: workspace.slug,
    brandName,
    primaryColour,
    logoUrl: workspace.logo_url,
    assistantName,
    publicPhone: workspace.public_phone?.trim() || null,
    publicEmail,
    publicPostalAddress: workspace.public_postal_address?.trim() || null,
    activeFormId: form?.id || null,
    activeFormPath: form ? `/w/${workspace.slug}/f/${form.slug}` : null,
    activeFormHeadline: form?.headline?.trim() || "New product enquiry form",
    surfaceBackground: withAlpha(primaryColour, "12", "#f4ede3"),
    cardBackground: withAlpha(primaryColour, "0d", "#fffdf9"),
  };
}
