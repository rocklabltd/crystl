import Link from "next/link";

import { setActiveWorkspaceAction } from "@/app/app/actions";
import { signOutAction } from "@/app/login/actions";
import { getCurrentWorkspaceContext, requireAuthenticatedUser } from "@/lib/auth";

const navigation = [
  { href: "/app/dashboard", label: "Dashboard" },
  { href: "/app/opportunities", label: "Opportunities" },
  { href: "/app/requests", label: "Requests" },
  { href: "/app/contacts", label: "Contacts" },
  { href: "/app/aimee-chats", label: "Aimee chats" },
  { href: "/app/suppliers", label: "Suppliers" },
  { href: "/app/forms", label: "Forms" },
  { href: "/app/settings", label: "Settings" },
];

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuthenticatedUser();
  const context = await getCurrentWorkspaceContext();
  const workspaceOptions = context?.workspaces ?? [];
  const activeWorkspaceSlug = context?.workspace?.slug ?? "";
  const switchWorkspace = context?.workspaces?.length ? setActiveWorkspaceAction : null;

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-neutral-950">
      <div className="flex min-h-screen flex-col px-3 py-4 lg:flex-row lg:gap-5 lg:px-4">
        <aside className="w-full rounded-[28px] bg-[#1b1713] p-5 text-[#f8f4ec] lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:w-60 lg:flex-none">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[#b9a995]">Crystl v1.1</p>
            <h2 className="mt-4 text-[2rem] font-semibold leading-none">
              {context?.workspace?.brand_name || context?.workspace?.name || "Workspace"}
            </h2>
            <p className="mt-2 text-sm text-[#d7cab8]">
              {context?.workspace?.slug || "No workspace linked yet"}
            </p>
          </div>

          <nav className="mt-8 space-y-1.5 text-sm">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="block rounded-xl px-4 py-2.5 transition hover:bg-white/8">
                {item.label}
              </Link>
            ))}
          </nav>

          {switchWorkspace && workspaceOptions.length > 1 ? (
            <form action={switchWorkspace} className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
              <label htmlFor="workspace_slug" className="text-xs uppercase tracking-[0.2em] text-[#b9a995]">
                Workspace
              </label>
              <select
                id="workspace_slug"
                name="workspace_slug"
                defaultValue={activeWorkspaceSlug}
                className="mt-3 w-full rounded-xl border border-white/10 bg-[#241f1a] px-3 py-3 text-sm text-[#f8f4ec]"
              >
                {workspaceOptions.map((workspace) => (
                  <option key={workspace.id} value={workspace.slug}>
                    {workspace.brand_name || workspace.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="mt-3 w-full rounded-xl border border-white/15 px-4 py-3 text-left text-sm transition hover:bg-white/8"
              >
                Switch workspace
              </button>
            </form>
          ) : null}

          <form action={signOutAction} className="mt-6">
            <button
              type="submit"
              className="w-full rounded-xl border border-white/15 px-4 py-3 text-left text-sm transition hover:bg-white/8"
            >
              Sign out
            </button>
          </form>
        </aside>

        <div className="mt-4 min-w-0 flex-1 lg:mt-0">
          <div className="rounded-[32px] border border-black/8 bg-[#fcfaf7] p-6 shadow-[0_30px_80px_rgba(24,24,27,0.06)] lg:p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}


