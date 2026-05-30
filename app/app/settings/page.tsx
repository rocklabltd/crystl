import { requireWorkspaceContext } from "@/lib/auth";
import { createSupabaseServerComponentClient } from "@/lib/supabase/server";

import { updateWorkspaceMemberRoleAction } from "./team/actions";
import { updateWorkspaceSettingsAction } from "./workspace/actions";

type MemberRecord = {
  id: string;
  user_id: string;
  role: string;
  created_at: string;
};

type ProfileRecord = {
  id: string;
  full_name: string | null;
  email: string | null;
};

const inboxPollHourOptions = Array.from({ length: 24 }, (_, hour) => ({
  value: hour,
  label: `${hour.toString().padStart(2, "0")}:00`,
}));

function flashMessage(error?: string, saved?: string) {
  if (saved === "workspace") {
    return { tone: "success", text: "Workspace settings updated." };
  }

  if (saved === "role") {
    return { tone: "success", text: "Team member role updated." };
  }

  switch (error) {
    case "forbidden":
      return { tone: "error", text: "Only owners can update settings and team access." };
    case "validation":
      return { tone: "error", text: "Please check the settings values and try again." };
    case "last-owner":
      return { tone: "error", text: "You must keep at least one owner in the workspace." };
    case "save":
      return { tone: "error", text: "We could not save that settings change." };
    default:
      return null;
  }
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { workspace, membership, user } = await requireWorkspaceContext();
  const resolvedSearchParams = await searchParams;
  const message = flashMessage(resolvedSearchParams.error, resolvedSearchParams.saved);
  const supabase = await createSupabaseServerComponentClient();

  const { data: memberRows } = await supabase
    .from("workspace_members")
    .select("id, user_id, role, created_at")
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: true });

  const members = (memberRows ?? []) as MemberRecord[];
  const userIds = members.map((member) => member.user_id);
  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", userIds)
    : { data: [] as ProfileRecord[] };

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return (
    <div>
      <div className="border-b border-black/8 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">
          Settings
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-neutral-950">Workspace settings</h1>
        <p className="mt-2 text-neutral-600">
          Manage brand defaults, public details, and team access for {workspace.brand_name || workspace.name}.
        </p>
      </div>

      {message ? (
        <p
          className={[
            "mt-6 rounded-2xl px-4 py-3 text-sm",
            message.tone === "success"
              ? "border border-green-200 bg-green-50 text-green-800"
              : "border border-red-200 bg-red-50 text-red-700",
          ].join(" ")}
        >
          {message.text}
        </p>
      ) : null}

      <section className="mt-6 rounded-3xl border border-black/8 bg-white p-6">
        <div className="border-b border-black/8 pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Workspace
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-neutral-950">Brand and quoting defaults</h2>
        </div>

        <form action={updateWorkspaceSettingsAction} className="mt-5 grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div><label htmlFor="name" className="block text-sm font-medium text-neutral-800">Workspace name</label><input id="name" name="name" defaultValue={workspace.name} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="brand_name" className="block text-sm font-medium text-neutral-800">Brand name</label><input id="brand_name" name="brand_name" defaultValue={workspace.brand_name || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="default_currency" className="block text-sm font-medium text-neutral-800">Default currency</label><input id="default_currency" name="default_currency" defaultValue={workspace.default_currency || "GBP"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="quote_prefix" className="block text-sm font-medium text-neutral-800">Quote prefix</label><input id="quote_prefix" name="quote_prefix" defaultValue={workspace.quote_prefix || "Q"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="assistant_name" className="block text-sm font-medium text-neutral-800">Assistant name</label><input id="assistant_name" name="assistant_name" defaultValue={workspace.assistant_name || "Aimee"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="public_phone" className="block text-sm font-medium text-neutral-800">Public phone</label><input id="public_phone" name="public_phone" defaultValue={workspace.public_phone || ""} placeholder="+44 ..." className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="public_email" className="block text-sm font-medium text-neutral-800">Public email</label><input id="public_email" name="public_email" defaultValue={workspace.public_email || "sales@supplementlab.uk"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="admin_notification_email" className="block text-sm font-medium text-neutral-800">New opportunity notification email</label><input id="admin_notification_email" name="admin_notification_email" defaultValue={workspace.admin_notification_email || "martin@bodyandmindbotanicals.com"} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /><p className="mt-2 text-xs text-neutral-500">Internal alerts for new website, Aimee, and email enquiries will go here.</p></div>
            <div><label htmlFor="inbound_email_poll_hour" className="block text-sm font-medium text-neutral-800">Automatic inbox check time</label><select id="inbound_email_poll_hour" name="inbound_email_poll_hour" defaultValue={String(workspace.inbound_email_poll_hour ?? 6)} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3">{inboxPollHourOptions.map((option) => (<option key={option.value} value={option.value}>{option.label} London time</option>))}</select><p className="mt-2 text-xs text-neutral-500">Preferred daily inbox-check time. Manual inbox checks still work anytime. Full scheduler control needs the Vercel project on Pro.</p></div>
            <div className="md:col-span-2"><label htmlFor="public_postal_address" className="block text-sm font-medium text-neutral-800">Public postal address</label><textarea id="public_postal_address" name="public_postal_address" defaultValue={workspace.public_postal_address || ""} className="mt-1 min-h-28 w-full rounded-xl border border-neutral-200 px-4 py-3" placeholder={"Supplement Lab\nStreet\nTown\nPostcode"} /></div>
            <div><label htmlFor="primary_colour" className="block text-sm font-medium text-neutral-800">Primary colour</label><input id="primary_colour" name="primary_colour" defaultValue={workspace.primary_colour || ""} placeholder="#171717" className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
            <div><label htmlFor="logo_url" className="block text-sm font-medium text-neutral-800">Logo URL</label><input id="logo_url" name="logo_url" defaultValue={workspace.logo_url || ""} className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3" /></div>
          </div>
          <button type="submit" disabled={membership.role !== "owner"} className="inline-flex w-fit rounded-xl bg-neutral-950 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-neutral-300">Save workspace settings</button>
        </form>
      </section>

      <section className="mt-6 rounded-3xl border border-black/8 bg-white overflow-hidden">
        <div className="border-b border-black/8 px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Team
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-neutral-950">Workspace members</h2>
          <p className="mt-2 text-neutral-600">
            Review access levels for everyone working in {workspace.brand_name || workspace.name}.
          </p>
        </div>

        <div className="grid grid-cols-[1.2fr_1fr_180px_140px] gap-4 border-b border-black/8 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
          <span>Member</span>
          <span>Email</span>
          <span>Role</span>
          <span>Joined</span>
        </div>
        {members.length ? (
          members.map((member) => {
            const profile = profileMap.get(member.user_id);
            const updateRole = updateWorkspaceMemberRoleAction.bind(null, member.id);

            return (
              <div key={member.id} className="grid grid-cols-[1.2fr_1fr_180px_140px] gap-4 border-b border-black/6 px-6 py-4 text-sm last:border-b-0">
                <div>
                  <p className="font-medium text-neutral-950">{profile?.full_name || "Unnamed teammate"}</p>
                  {member.user_id === user.id ? <p className="mt-1 text-xs uppercase tracking-[0.16em] text-neutral-500">You</p> : null}
                </div>
                <div className="text-neutral-700">{profile?.email || "No email"}</div>
                <form action={updateRole}>
                  <select name="role" defaultValue={member.role} disabled={membership.role !== "owner"} className="w-full rounded-xl border border-neutral-200 px-4 py-3 disabled:cursor-not-allowed disabled:bg-neutral-100">
                    <option value="owner">Owner</option>
                    <option value="manager">Manager</option>
                    <option value="sales">Sales</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  {membership.role === "owner" ? <button type="submit" className="mt-2 text-xs font-medium uppercase tracking-[0.16em] text-neutral-600 underline underline-offset-4">Save role</button> : null}
                </form>
                <div className="text-neutral-700">{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(member.created_at))}</div>
              </div>
            );
          })
        ) : (
          <div className="px-6 py-12 text-center text-sm text-neutral-600">No workspace members found.</div>
        )}
      </section>
    </div>
  );
}
