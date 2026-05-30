'use server'

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ACTIVE_WORKSPACE_COOKIE, FALLBACK_WORKSPACE_SLUG, clearActiveWorkspaceCookie, setActiveWorkspaceCookie } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseActionClient } from "@/lib/supabase/server";
import { authSchema, type AuthFormState } from "@/lib/validators/auth";

function getPreferredWorkspaceSlugs() {
  return Array.from(
    new Set(
      [process.env.NEXT_PUBLIC_DEFAULT_WORKSPACE_SLUG, FALLBACK_WORKSPACE_SLUG]
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

async function ensureDefaultWorkspaceMembership(userId: string) {
  const preferredWorkspaceSlugs = getPreferredWorkspaceSlugs();
  if (preferredWorkspaceSlugs.length === 0) {
    return false;
  }

  const admin = createSupabaseAdminClient();
  const { data: workspaces, error: workspaceError } = await admin
    .from("workspaces")
    .select("id, slug")
    .in("slug", preferredWorkspaceSlugs);

  if (workspaceError || !workspaces?.length) {
    console.error("Workspace bootstrap lookup error:", workspaceError);
    return false;
  }

  const workspace =
    preferredWorkspaceSlugs
      .map((slug) => workspaces.find((entry) => entry.slug === slug))
      .find((entry) => Boolean(entry)) ?? null;

  if (!workspace) {
    return false;
  }

  const { data: existingMembership, error: existingMembershipError } = await admin
    .from("workspace_members")
    .select("id")
    .eq("workspace_id", workspace.id)
    .eq("user_id", userId)
    .maybeSingle();

  if (existingMembershipError) {
    console.error("Workspace membership lookup error:", existingMembershipError);
    return false;
  }

  if (existingMembership) {
    return true;
  }

  const { count, error: countError } = await admin
    .from("workspace_members")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id);

  if (countError) {
    console.error("Workspace member count error:", countError);
    return false;
  }

  const role = (count ?? 0) > 0 ? "sales" : "owner";
  const { error: insertError } = await admin.from("workspace_members").insert({
    workspace_id: workspace.id,
    user_id: userId,
    role,
  });

  if (insertError) {
    console.error("Workspace bootstrap insert error:", insertError);
    return false;
  }

  return true;
}

async function syncActiveWorkspaceCookieForUser(userId: string) {
  const admin = createSupabaseAdminClient();
  const preferredWorkspaceSlugs = getPreferredWorkspaceSlugs();

  const { data: membershipRows, error: membershipError } = await admin
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId);

  if (membershipError || !membershipRows?.length) {
    if (membershipError) {
      console.error("Workspace cookie membership lookup error:", membershipError);
    }
    await clearActiveWorkspaceCookie();
    return;
  }

  const workspaceIds = membershipRows.map((entry) => entry.workspace_id);
  const { data: workspaceRows, error: workspaceError } = await admin
    .from("workspaces")
    .select("id, slug")
    .in("id", workspaceIds);

  if (workspaceError || !workspaceRows?.length) {
    if (workspaceError) {
      console.error("Workspace cookie workspace lookup error:", workspaceError);
    }
    await clearActiveWorkspaceCookie();
    return;
  }

  const cookieStore = await cookies();
  const currentWorkspaceSlug = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value?.trim();
  const activeWorkspace =
    workspaceRows.find((workspace) => workspace.slug === currentWorkspaceSlug) ??
    preferredWorkspaceSlugs
      .map((slug) => workspaceRows.find((workspace) => workspace.slug === slug))
      .find((workspace) => Boolean(workspace)) ??
    workspaceRows[0];

  if (!activeWorkspace?.slug) {
    await clearActiveWorkspaceCookie();
    return;
  }

  await setActiveWorkspaceCookie(activeWorkspace.slug);
}

function isLocalAppEnv() {
  return (process.env.APP_ENV || "").toLowerCase() === "local";
}

async function autoConfirmLocalUserByEmail(email: string) {
  if (!isLocalAppEnv()) {
    return false;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.auth.admin.listUsers();

  if (error) {
    console.error("Local auth user lookup error:", error);
    return false;
  }

  const targetUser = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
  if (!targetUser?.id) {
    return false;
  }

  const { error: confirmError } = await admin.auth.admin.updateUserById(targetUser.id, {
    email_confirm: true,
  });

  if (confirmError) {
    console.error("Local auth confirm error:", confirmError);
    return false;
  }

  return true;
}

export async function loginAction(
  _state: AuthFormState | void,
  formData: FormData
): Promise<AuthFormState | void> {
  const validatedFields = authSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      values: {
        email: String(formData.get("email") ?? "").trim(),
      },
    };
  }

  const { email, password } = validatedFields.data;
  const supabase = await createSupabaseActionClient();
  let signInResult = await supabase.auth.signInWithPassword({ email, password });

  if (signInResult.error && signInResult.error.message.toLowerCase().includes("email not confirmed")) {
    const confirmed = await autoConfirmLocalUserByEmail(email);
    if (confirmed) {
      signInResult = await supabase.auth.signInWithPassword({ email, password });
    }
  }

  if (signInResult.error) {
    return {
      message: signInResult.error.message.toLowerCase().includes("email not confirmed")
        ? "This account still needs email confirmation. In local mode, try signing in one more time."
        : "We could not sign you in with those details.",
      values: { email },
    };
  }

  if (isLocalAppEnv() && signInResult.data.user?.id) {
    await ensureDefaultWorkspaceMembership(signInResult.data.user.id);
  }

  if (signInResult.data.user?.id) {
    await syncActiveWorkspaceCookieForUser(signInResult.data.user.id);
  }

  redirect("/app/dashboard");
}

export async function signupAction(
  _state: AuthFormState | void,
  formData: FormData
): Promise<AuthFormState | void> {
  const validatedFields = authSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      values: {
        name: String(formData.get("name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
      },
    };
  }

  const { name, email, password } = validatedFields.data;
  const supabase = await createSupabaseActionClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name || email,
      },
    },
  });

  if (error) {
    return {
      message: error.message,
      values: { name, email },
    };
  }

  if (data.user?.id && isLocalAppEnv()) {
    await ensureDefaultWorkspaceMembership(data.user.id);
  }

  if (!data.session && isLocalAppEnv()) {
    const confirmed = await autoConfirmLocalUserByEmail(email);

    if (confirmed) {
      const signInResult = await supabase.auth.signInWithPassword({ email, password });

      if (!signInResult.error) {
        if (signInResult.data.user?.id) {
          await ensureDefaultWorkspaceMembership(signInResult.data.user.id);
          await syncActiveWorkspaceCookieForUser(signInResult.data.user.id);
        }
        redirect("/app/dashboard");
      }
    }
  }

  if (data.session) {
    if (data.user?.id && isLocalAppEnv()) {
      await ensureDefaultWorkspaceMembership(data.user.id);
    }
    if (data.user?.id) {
      await syncActiveWorkspaceCookieForUser(data.user.id);
    }
    redirect("/app/dashboard");
  }

  return {
    message: isLocalAppEnv()
      ? "Account created, but we could not start the session automatically. Try signing in now."
      : "Account created. Check your email to confirm the account before signing in.",
    values: { email },
  };
}

export async function signOutAction() {
  const supabase = await createSupabaseActionClient();
  await supabase.auth.signOut();
  await clearActiveWorkspaceCookie();
  redirect("/login");
}
