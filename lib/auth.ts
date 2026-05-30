import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

export const ACTIVE_WORKSPACE_COOKIE = "crystl-workspace-slug";
export const FALLBACK_WORKSPACE_SLUG = "supplement-lab";

type WorkspaceRecord = {
  id: string;
  name: string;
  slug: string;
  brand_name: string | null;
  primary_colour: string | null;
  logo_url: string | null;
  assistant_name: string | null;
  public_phone: string | null;
  public_email: string | null;
  public_postal_address: string | null;
  admin_notification_email: string | null;
  inbound_email_poll_hour: number | null;
  quote_prefix: string | null;
  default_currency: string | null;
};

type WorkspaceMembershipRecord = {
  workspace_id: string;
  role: string;
};

type WorkspaceOption = WorkspaceRecord & {
  role: string;
};

function getPreferredWorkspaceSlugs() {
  return Array.from(
    new Set(
      [process.env.NEXT_PUBLIC_DEFAULT_WORKSPACE_SLUG, FALLBACK_WORKSPACE_SLUG]
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

function buildActiveWorkspaceCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.APP_ENV !== "local",
  };
}

export async function setActiveWorkspaceCookie(workspaceSlug: string) {
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_WORKSPACE_COOKIE, workspaceSlug, buildActiveWorkspaceCookieOptions());
}

export async function clearActiveWorkspaceCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_WORKSPACE_COOKIE);
}

export const getAuthenticatedUser = cache(async () => {
  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
});

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export const getCurrentWorkspaceContext = cache(async () => {
  const user = await getAuthenticatedUser();

  if (!user) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  const { data: membershipRows, error: membershipError } = await admin
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (membershipError) {
    console.error("Workspace membership query error:", {
      message: membershipError.message,
      code: membershipError.code,
      details: membershipError.details,
      hint: membershipError.hint,
    });
    return { user, membership: null, workspace: null };
  }

  const memberships = (membershipRows ?? []) as WorkspaceMembershipRecord[];
  if (memberships.length === 0) {
    return { user, membership: null, workspace: null, workspaces: [] as WorkspaceOption[] };
  }

  const workspaceIds = memberships.map((membership) => membership.workspace_id);
  const { data: workspaceRows, error: workspaceError } = await admin
    .from("workspaces")
    .select("id, name, slug, brand_name, primary_colour, logo_url, assistant_name, public_phone, public_email, public_postal_address, admin_notification_email, inbound_email_poll_hour, quote_prefix, default_currency")
    .in("id", workspaceIds);

  if (workspaceError) {
    console.error("Workspace lookup error:", {
      message: workspaceError.message,
      code: workspaceError.code,
      details: workspaceError.details,
      hint: workspaceError.hint,
    });
    return { user, membership: null, workspace: null, workspaces: [] as WorkspaceOption[] };
  }

  const workspaceMap = new Map(((workspaceRows ?? []) as WorkspaceRecord[]).map((workspace) => [workspace.id, workspace]));
  const workspaceOptions = memberships.flatMap((membership) => {
    const workspace = workspaceMap.get(membership.workspace_id);
    if (!workspace) {
      return [];
    }

    return [{ ...workspace, role: membership.role }];
  });

  const cookieStore = await cookies();
  const activeWorkspaceSlug = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value?.trim();
  const preferredWorkspaceSlugs = getPreferredWorkspaceSlugs();
  const membership =
    memberships.find((entry) => {
      const workspace = workspaceMap.get(entry.workspace_id);
      return workspace?.slug === activeWorkspaceSlug;
    }) ??
    memberships.find((entry) => {
      const workspace = workspaceMap.get(entry.workspace_id);
      return workspace ? preferredWorkspaceSlugs.includes(workspace.slug) : false;
    }) ??
    memberships[0];

  const workspace = workspaceMap.get(membership.workspace_id) ?? null;

  return {
    user,
    membership: {
      workspace_id: membership.workspace_id,
      role: membership.role,
    },
    workspace,
    workspaces: workspaceOptions,
  };
});

export async function requireWorkspaceContext() {
  const context = await getCurrentWorkspaceContext();

  if (!context?.user) {
    redirect("/login");
  }

  if (!context.workspace || !context.membership) {
    redirect("/app/no-workspace");
  }

  return context as {
    user: NonNullable<typeof context.user>;
    membership: NonNullable<typeof context.membership>;
    workspace: NonNullable<typeof context.workspace>;
  };
}
